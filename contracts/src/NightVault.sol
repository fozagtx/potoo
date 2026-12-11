// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {IFeed} from "./interfaces/IFeed.sol";
import {IPool} from "./interfaces/IPool.sol";
import {IPositionManager} from "./interfaces/IPositionManager.sol";

/// @title NightVault
/// @notice Holds one person's stock and USDC. An agent may place them in one pool and take them back out,
/// inside limits the owner sets. Only the owner can withdraw, and the owner never needs the agent to leave.
/// @dev Each vault is a minimal clone. The pool, position manager and feed are fixed in the implementation.
abstract contract NightVault is ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Limits {
        uint128 capUsdc; // most the position may be worth when opened, 6 decimals
        int24 maxWidth; // widest range, in ticks (100 ticks is about 1%)
        uint16 maxDriftBps; // furthest the pool may be from the feed when opening
    }

    struct OpenParams {
        int24 tickLower;
        int24 tickUpper;
        uint256 amount0Desired;
        uint256 amount1Desired;
        uint256 amount0Min;
        uint256 amount1Min;
        uint256 deadline;
    }

    IPool public immutable pool;
    IPositionManager public immutable positionManager;
    IFeed public immutable feed;
    IERC20 public immutable stock;
    IERC20 public immutable usdc;
    bool public immutable stockIsToken0;

    address public owner;
    address public agent;
    Limits public limits;
    /// @notice The open position, or 0 when everything is idle in the vault.
    uint256 public tokenId;

    event AgentChanged(address agent);
    event LimitsChanged(uint128 capUsdc, int24 maxWidth, uint16 maxDriftBps);
    event Deposited(uint256 stockAmount, uint256 usdcAmount);
    event Withdrawn(address token, uint256 amount);
    event Opened(uint256 indexed tokenId, int24 tickLower, int24 tickUpper, uint256 stockAmount, uint256 usdcAmount);
    event Closed(uint256 indexed tokenId, uint256 stockAmount, uint256 usdcAmount);
    event FeesCollected(uint256 indexed tokenId, uint256 stockAmount, uint256 usdcAmount);

    error NotOwner();
    error NotAllowed();
    error AlreadyInitialized();
    error BadSetup();
    error BadLimits();
    error PositionOpen();
    error NoPosition();
    error RangeTooWide();
    error PriceOutsideRange();
    error TooFarFromFeed();
    error BadFeed();
    error OverCap();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyOwnerOrAgent() {
        if (msg.sender != owner && msg.sender != agent) revert NotAllowed();
        _;
    }

    constructor(IPool pool_, IPositionManager positionManager_, IFeed feed_, IERC20 stock_, IERC20 usdc_) {
        (address token0, address token1) = (pool_.token0(), pool_.token1());
        bool stockFirst = token0 == address(stock_);
        if (!stockFirst && token1 != address(stock_)) revert BadSetup();
        if ((stockFirst ? token1 : token0) != address(usdc_)) revert BadSetup();
        // The price maths below assumes exactly these decimals.
        if (IERC20Metadata(address(stock_)).decimals() != 8 || IERC20Metadata(address(usdc_)).decimals() != 6) {
            revert BadSetup();
        }
        if (feed_.decimals() != 8) revert BadSetup();

        pool = pool_;
        positionManager = positionManager_;
        feed = feed_;
        stock = stock_;
        usdc = usdc_;
        stockIsToken0 = stockFirst;
        owner = address(0xdead); // the implementation itself can never be used
    }

    /// @dev Called by the factory in the same transaction that creates the clone.
    function initialize(address owner_, address agent_, Limits calldata limits_) external {
        if (owner != address(0)) revert AlreadyInitialized();
        if (owner_ == address(0)) revert BadSetup();
        owner = owner_;
        _setAgent(agent_);
        _setLimits(limits_);
    }

    // ------------------------------------------------------------------ owner

    /// @notice Choose the agent, or pass the zero address to switch it off.
    function setAgent(address agent_) external onlyOwner {
        _setAgent(agent_);
    }

    function setLimits(Limits calldata limits_) external onlyOwner {
        _setLimits(limits_);
    }

    function deposit(uint256 stockAmount, uint256 usdcAmount) external onlyOwner nonReentrant {
        if (stockAmount > 0) stock.safeTransferFrom(msg.sender, address(this), stockAmount);
        if (usdcAmount > 0) usdc.safeTransferFrom(msg.sender, address(this), usdcAmount);
        emit Deposited(stockAmount, usdcAmount);
    }

    /// @notice Send tokens that are idle in the vault to the owner.
    function withdraw(IERC20 token, uint256 amount) external onlyOwner nonReentrant {
        _withdraw(token, amount);
    }

    /// @notice Close any position and send everything to the owner, in one transaction.
    function exit(uint256 amount0Min, uint256 amount1Min, uint256 deadline) external onlyOwner nonReentrant {
        if (tokenId != 0) _close(amount0Min, amount1Min, deadline);
        _withdraw(stock, stock.balanceOf(address(this)));
        _withdraw(usdc, usdc.balanceOf(address(this)));
    }

    // --------------------------------------------------------- agent or owner

    /// @notice Put idle tokens to work in one range around the current price. What does not fit stays idle.
    function open(OpenParams calldata p) external onlyOwnerOrAgent nonReentrant {
        if (tokenId != 0) revert PositionOpen();
        if (p.tickUpper - p.tickLower > limits.maxWidth) revert RangeTooWide();
        (uint160 sqrtPriceX96, int24 tick) = pool.slot0();
        if (tick < p.tickLower || tick >= p.tickUpper) revert PriceOutsideRange();
        uint256 feedPrice = _feedPrice();
        _checkDrift(_poolPrice(sqrtPriceX96), feedPrice);

        (IERC20 token0, IERC20 token1) = stockIsToken0 ? (stock, usdc) : (usdc, stock);
        token0.forceApprove(address(positionManager), p.amount0Desired);
        token1.forceApprove(address(positionManager), p.amount1Desired);
        (uint256 id, uint256 amount0, uint256 amount1) = _mint(address(token0), address(token1), p);
        token0.forceApprove(address(positionManager), 0);
        token1.forceApprove(address(positionManager), 0);
        tokenId = id;

        (uint256 stockAmount, uint256 usdcAmount) = _order(amount0, amount1);
        if (usdcAmount + Math.mulDiv(stockAmount, feedPrice, 1e10) > limits.capUsdc) revert OverCap();
        emit Opened(id, p.tickLower, p.tickUpper, stockAmount, usdcAmount);
    }

    /// @notice Take the whole position, and its fees, back into the vault.
    function close(uint256 amount0Min, uint256 amount1Min, uint256 deadline) external onlyOwnerOrAgent nonReentrant {
        _close(amount0Min, amount1Min, deadline);
    }

    /// @notice Take only the fees back into the vault.
    function collect() external onlyOwnerOrAgent nonReentrant {
        uint256 id = tokenId;
        if (id == 0) revert NoPosition();
        (uint256 amount0, uint256 amount1) = _collectAll(id);
        (uint256 stockAmount, uint256 usdcAmount) = _order(amount0, amount1);
        emit FeesCollected(id, stockAmount, usdcAmount);
    }

    // ---------------------------------------------------------------- internal

    /// @dev The one call that differs between Uniswap V3 and Slipstream. The vault must be the recipient.
    function _mint(address token0, address token1, OpenParams calldata p)
        internal
        virtual
        returns (uint256 id, uint256 amount0, uint256 amount1);

    function _close(uint256 amount0Min, uint256 amount1Min, uint256 deadline) private {
        uint256 id = tokenId;
        if (id == 0) revert NoPosition();
        tokenId = 0;
        (,,,,,,, uint128 liquidity,,,,) = positionManager.positions(id);
        (uint256 amount0, uint256 amount1) = positionManager.decreaseLiquidity(
            IPositionManager.DecreaseLiquidityParams(id, liquidity, amount0Min, amount1Min, deadline)
        );
        (uint256 total0, uint256 total1) = _collectAll(id);
        positionManager.burn(id);

        (uint256 stockAmount, uint256 usdcAmount) = _order(amount0, amount1);
        emit Closed(id, stockAmount, usdcAmount);
        (stockAmount, usdcAmount) = _order(total0 - amount0, total1 - amount1);
        emit FeesCollected(id, stockAmount, usdcAmount);
    }

    function _collectAll(uint256 id) private returns (uint256, uint256) {
        return positionManager.collect(
            IPositionManager.CollectParams(id, address(this), type(uint128).max, type(uint128).max)
        );
    }

    function _withdraw(IERC20 token, uint256 amount) private {
        if (amount == 0) return;
        token.safeTransfer(owner, amount);
        emit Withdrawn(address(token), amount);
    }

    function _setAgent(address agent_) private {
        agent = agent_;
        emit AgentChanged(agent_);
    }

    function _setLimits(Limits calldata l) private {
        if (l.capUsdc == 0 || l.maxWidth <= 0 || l.maxDriftBps == 0 || l.maxDriftBps > 5_000) revert BadLimits();
        limits = l;
        emit LimitsChanged(l.capUsdc, l.maxWidth, l.maxDriftBps);
    }

    /// @dev Stops the agent from opening against a pool price someone has pushed away from the feed.
    function _checkDrift(uint256 poolPrice, uint256 feedPrice) private view {
        uint256 gap = poolPrice > feedPrice ? poolPrice - feedPrice : feedPrice - poolPrice;
        if (gap * 10_000 > feedPrice * limits.maxDriftBps) revert TooFarFromFeed();
    }

    /// @dev Dollars per whole stock token, 8 decimals.
    function _feedPrice() private view returns (uint256) {
        (, int256 answer,,,) = feed.latestRoundData();
        if (answer <= 0) revert BadFeed();
        return uint256(answer);
    }

    /// @dev Dollars per whole stock token, 8 decimals, from an 8 decimal stock and 6 decimal USDC.
    function _poolPrice(uint160 sqrtPriceX96) private view returns (uint256) {
        uint256 ratioX96 = Math.mulDiv(sqrtPriceX96, sqrtPriceX96, 1 << 96); // token1 per token0
        return stockIsToken0 ? Math.mulDiv(ratioX96, 1e10, 1 << 96) : Math.mulDiv(1 << 96, 1e10, ratioX96);
    }

    function _order(uint256 amount0, uint256 amount1) private view returns (uint256 stockAmount, uint256 usdcAmount) {
        return stockIsToken0 ? (amount0, amount1) : (amount1, amount0);
    }
}
