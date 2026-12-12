// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {NightVault} from "../src/NightVault.sol";
import {UniswapFixture} from "./UniswapFixture.sol";

/// @dev The fuzzer plays a hostile agent and a market that moves. It calls only the functions below.
abstract contract HostileAgentInvariant is UniswapFixture {
    uint256 constant DUST = 5; // smallest units lost to rounding by the pool

    uint256 public opens;
    uint256 public closes;

    function _setUp(bool stockFirst) internal {
        deployAll(stockFirst);
        vm.prank(owner);
        vault.deposit(10e8, 2_700e6);
        targetContract(address(this));
        bytes4[] memory calls = new bytes4[](6);
        calls[0] = this.agentOpens.selector;
        calls[1] = this.agentCloses.selector;
        calls[2] = this.agentCollects.selector;
        calls[3] = this.agentCallsAnything.selector;
        calls[4] = this.marketMoves.selector;
        calls[5] = this.agentOpensSensibly.selector;
        targetSelector(FuzzSelector(address(this), calls));
        targetSender(address(0xbeef));
    }

    /// @dev Checks that one agent call, at a standing price, costs the vault nothing but dust.
    modifier keepsValue() {
        (uint160 sqrtPriceX96,) = pool.slot0();
        uint256 price = _price(sqrtPriceX96);
        uint256 before = totalValue(price);
        _;
        assertGe(totalValue(price) + DUST * (1 + price / 1e10), before, "agent call lost value");
    }

    function agentOpens(int24 lower, int24 upper, uint256 amount0, uint256 amount1) external keepsValue {
        NightVault.OpenParams memory p = openParams(100);
        p.tickLower += int24(bound(lower, -100, 100)) * 10;
        p.tickUpper += int24(bound(upper, -100, 100)) * 10;
        p.amount0Desired = bound(amount0, 0, p.amount0Desired * 2);
        p.amount1Desired = bound(amount1, 0, p.amount1Desired * 2);
        vm.prank(agent);
        try vault.open(p) {
            opens++;
        } catch {}
    }

    function agentOpensSensibly(int24 half) external keepsValue {
        NightVault.OpenParams memory p = openParams(int24(bound(half, 1, 40)) * 10);
        vm.prank(agent);
        try vault.open(p) {
            opens++;
        } catch {}
    }

    function agentCloses() external keepsValue {
        vm.prank(agent);
        try vault.close(0, 0, block.timestamp) {
            closes++;
        } catch {}
    }

    function agentCollects() external keepsValue {
        vm.prank(agent);
        try vault.collect() {} catch {}
    }

    function agentCallsAnything(uint8 pick, address to, uint256 amount) external keepsValue {
        bytes[] memory calls = new bytes[](8);
        calls[0] = abi.encodeCall(vault.withdraw, (IERC20(usdc), amount));
        calls[1] = abi.encodeCall(vault.withdraw, (IERC20(stock), amount));
        calls[2] = abi.encodeCall(vault.exit, (0, 0, block.timestamp));
        calls[3] = abi.encodeCall(vault.setAgent, (to));
        calls[4] = abi.encodeCall(vault.setLimits, (NightVault.Limits(type(uint128).max, 800_000, 5_000)));
        calls[5] = abi.encodeCall(vault.initialize, (to, to, NightVault.Limits(1, 1, 1)));
        calls[6] = abi.encodeCall(vault.deposit, (amount, amount));
        calls[7] = abi.encodeWithSelector(bytes4(keccak256(abi.encode(amount))), to, amount);
        vm.prank(agent);
        (bool ok,) = address(vault).call(calls[pick % 8]);
        assertFalse(ok, "agent reached an owner function");
    }

    /// @dev Half the moves stay inside the 2% drift limit, so the agent often has a chance to open.
    function marketMoves(uint256 price, bool far) external {
        uint256 percent = far ? 10 : 1;
        movePool(bound(price, PRICE * (100 - percent) / 100, PRICE * (100 + percent) / 100));
    }

    /// Tokens only ever sit in the vault, the pool, or where they were before.
    function invariant_agentNeverHoldsFundsAndNothingLeaks() public view {
        assertEq(stock.balanceOf(agent) + usdc.balanceOf(agent), 0);
        assertEq(stock.balanceOf(owner) + usdc.balanceOf(owner), 0);
        assertEq(stock.balanceOf(MANAGER) + usdc.balanceOf(MANAGER), 0);
        uint256 placed =
            stock.balanceOf(address(vault)) + stock.balanceOf(address(pool)) + stock.balanceOf(address(this));
        assertEq(placed, stock.totalSupply());
        placed = usdc.balanceOf(address(vault)) + usdc.balanceOf(address(pool)) + usdc.balanceOf(address(this));
        assertEq(placed, usdc.totalSupply());
    }

    function invariant_ownerStaysInCharge() public view {
        assertEq(vault.owner(), owner);
        assertEq(vault.agent(), agent);
        (uint128 cap, int24 width, uint16 drift) = vault.limits();
        assertEq(cap, 6_000e6);
        assertEq(width, 800);
        assertEq(drift, 200);
    }

    /// Whatever happened before, once the price and some of both tokens are back, the agent can open and close without loss.
    /// This also means every run includes a real position.
    function afterInvariant() public {
        if (vault.tokenId() != 0) this.agentCloses();
        movePool(PRICE);
        // A big price move can leave the vault with only one token, and a range needs both.
        stock.mint(owner, 0.5e8);
        usdc.mint(owner, 135e6);
        vm.prank(owner);
        vault.deposit(0.5e8, 135e6);
        (uint256 opened, uint256 closed) = (opens, closes);
        this.agentOpensSensibly(20);
        assertEq(opens, opened + 1, "the agent could not open again");
        this.agentCloses();
        assertEq(closes, closed + 1, "the agent could not close");
        invariant_agentNeverHoldsFundsAndNothingLeaks();
        invariant_ownerStaysInCharge();
    }

    function _price(uint160 s) private view returns (uint256) {
        uint256 ratio = uint256(s) * s >> 96;
        return stockIsToken0 ? ratio * 1e10 >> 96 : (1e10 << 96) / ratio;
    }
}

contract HostileAgentStockFirst is HostileAgentInvariant {
    function setUp() public {
        _setUp(true);
    }
}

contract HostileAgentUsdcFirst is HostileAgentInvariant {
    function setUp() public {
        _setUp(false);
    }
}
