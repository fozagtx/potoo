// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @notice A TEST token with no value. Anyone can claim a little every hour.
abstract contract TestToken is ERC20 {
    uint256 public constant FAUCET_WAIT = 1 hours;

    uint8 private immutable _decimals;
    uint256 public immutable faucetAmount;
    mapping(address => bool) public isOperator;
    mapping(address => uint256) public nextClaimAt;

    error NotOperator();
    error ClaimedRecently(uint256 nextClaimAt);

    modifier onlyOperator() {
        if (!isOperator[msg.sender]) revert NotOperator();
        _;
    }

    constructor(string memory name_, string memory symbol_, uint8 decimals_, uint256 faucetAmount_, address keeper)
        ERC20(name_, symbol_)
    {
        _decimals = decimals_;
        faucetAmount = faucetAmount_;
        isOperator[msg.sender] = true;
        isOperator[keeper] = true;
    }

    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    function claim() external {
        if (block.timestamp < nextClaimAt[msg.sender]) revert ClaimedRecently(nextClaimAt[msg.sender]);
        nextClaimAt[msg.sender] = block.timestamp + FAUCET_WAIT;
        _mint(msg.sender, faucetAmount);
    }

    /// @dev For the keeper, which needs tokens to move the test pool.
    function mint(address to, uint256 amount) external onlyOperator {
        _mint(to, amount);
    }
}
