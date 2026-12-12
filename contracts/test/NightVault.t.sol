// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {NightVault} from "../src/NightVault.sol";
import {NightVaultFactory} from "../src/NightVaultFactory.sol";
import {IPositionManager} from "../src/interfaces/IPositionManager.sol";
import {UniswapFixture} from "./UniswapFixture.sol";

abstract contract NightVaultTest is UniswapFixture {
    function _deposit() internal {
        vm.prank(owner);
        vault.deposit(10e8, 2_700e6);
    }

    function _open(int24 half) internal {
        NightVault.OpenParams memory p = openParams(half);
        vm.prank(agent);
        vault.open(p);
    }

    function test_openPutsTokensToWorkAndVaultOwnsThePosition() public {
        _deposit();
        _open(100);
        assertEq(IPositionManager(MANAGER).ownerOf(vault.tokenId()), address(vault));
        assertLt(usdc.balanceOf(address(vault)), 2_700e6);
        assertLt(stock.balanceOf(address(vault)), 10e8);
        assertEq(usdc.allowance(address(vault), MANAGER), 0);
        assertEq(stock.allowance(address(vault), MANAGER), 0);
    }

    function test_closeBringsEverythingBackWithFees() public {
        _deposit();
        uint256 before = totalValue(PRICE);
        _open(400);
        movePool(PRICE * 101 / 100);
        movePool(PRICE);
        vm.prank(agent);
        vault.close(0, 0, block.timestamp);
        assertEq(vault.tokenId(), 0);
        assertGt(usdc.balanceOf(address(vault)) + stock.balanceOf(address(vault)) * PRICE / 1e10, before);
    }

    function test_collectTakesOnlyFees() public {
        _deposit();
        _open(400);
        movePool(PRICE * 101 / 100);
        uint256 idleUsdc = usdc.balanceOf(address(vault));
        vm.prank(agent);
        vault.collect();
        uint256 fees = usdc.balanceOf(address(vault)) - idleUsdc;
        assertGt(fees, 0);
        assertLt(fees, 5e6);
        assertTrue(vault.tokenId() != 0);
        assertEq(usdc.balanceOf(agent), 0);
    }

    function test_ownerExitsWithoutTheAgent() public {
        _deposit();
        _open(100);
        vm.startPrank(owner);
        vault.setAgent(address(0));
        vault.exit(0, 0, block.timestamp);
        vm.stopPrank();
        assertApproxEqAbs(stock.balanceOf(owner), 10e8, 10);
        assertApproxEqAbs(usdc.balanceOf(owner), 2_700e6, 10);
        assertEq(stock.balanceOf(address(vault)) + usdc.balanceOf(address(vault)), 0);
    }

    function test_revokedAgentCanDoNothing() public {
        _deposit();
        _open(100);
        vm.prank(owner);
        vault.setAgent(address(0));
        NightVault.OpenParams memory p = openParams(100);
        vm.startPrank(agent);
        vm.expectRevert(NightVault.NotAllowed.selector);
        vault.close(0, 0, block.timestamp);
        vm.expectRevert(NightVault.NotAllowed.selector);
        vault.collect();
        vm.expectRevert(NightVault.NotAllowed.selector);
        vault.open(p);
        vm.stopPrank();
    }

    function test_agentCannotTouchOwnerFunctions() public {
        _deposit();
        vm.startPrank(agent);
        vm.expectRevert(NightVault.NotOwner.selector);
        vault.withdraw(IERC20(usdc), 1);
        vm.expectRevert(NightVault.NotOwner.selector);
        vault.exit(0, 0, block.timestamp);
        vm.expectRevert(NightVault.NotOwner.selector);
        vault.setAgent(agent);
        vm.expectRevert(NightVault.NotOwner.selector);
        vault.setLimits(NightVault.Limits(1, 1, 1));
        vm.expectRevert(NightVault.NotOwner.selector);
        vault.deposit(0, 0);
        vm.stopPrank();
    }

    function test_widthLimit() public {
        _deposit();
        NightVault.OpenParams memory p = openParams(410);
        vm.prank(agent);
        vm.expectRevert(NightVault.RangeTooWide.selector);
        vault.open(p);
    }

    function test_rangeMustHoldThePrice() public {
        _deposit();
        NightVault.OpenParams memory p = openParams(100);
        p.tickLower += 200;
        p.tickUpper += 200;
        vm.prank(agent);
        vm.expectRevert(NightVault.PriceOutsideRange.selector);
        vault.open(p);
    }

    function test_driftLimitStopsOpeningButNotClosing() public {
        _deposit();
        _open(100);
        movePool(PRICE * 1021 / 1000);
        vm.prank(agent);
        vault.close(0, 0, block.timestamp);
        NightVault.OpenParams memory p = openParams(100);
        vm.prank(agent);
        vm.expectRevert(NightVault.TooFarFromFeed.selector);
        vault.open(p);
    }

    function test_capLimit() public {
        _deposit();
        vm.prank(owner);
        vault.setLimits(NightVault.Limits(100e6, 800, 200));
        NightVault.OpenParams memory p = openParams(100);
        vm.prank(agent);
        vm.expectRevert(NightVault.OverCap.selector);
        vault.open(p);
    }

    function test_slippageMinimumsHold() public {
        _deposit();
        NightVault.OpenParams memory p = openParams(100);
        p.amount0Min = p.amount0Desired + 1;
        vm.prank(agent);
        vm.expectRevert("Price slippage check");
        vault.open(p);
        _open(100);
        vm.prank(agent);
        vm.expectRevert("Price slippage check");
        vault.close(type(uint128).max, 0, block.timestamp);
    }

    function test_onlyOnePositionAtATime() public {
        _deposit();
        _open(100);
        NightVault.OpenParams memory p = openParams(100);
        vm.prank(agent);
        vm.expectRevert(NightVault.PositionOpen.selector);
        vault.open(p);
    }

    function test_badFeedStopsOpening() public {
        _deposit();
        vm.mockCall(
            address(feed),
            abi.encodeCall(feed.latestRoundData, ()),
            abi.encode(uint80(1), int256(0), uint256(0), uint256(0), uint80(1))
        );
        NightVault.OpenParams memory p = openParams(100);
        vm.prank(agent);
        vm.expectRevert(NightVault.BadFeed.selector);
        vault.open(p);
    }

    function test_oneVaultEachAndNoSecondSetup() public {
        NightVault.Limits memory l = NightVault.Limits(1e6, 100, 100);
        vm.prank(owner);
        vm.expectRevert(NightVaultFactory.AlreadyHasVault.selector);
        factory.createVault(agent, l);
        vm.expectRevert(NightVault.AlreadyInitialized.selector);
        vault.initialize(agent, agent, l);
        NightVault implementation = NightVault(factory.implementation());
        vm.expectRevert(NightVault.AlreadyInitialized.selector);
        implementation.initialize(agent, agent, l);
        assertEq(factory.vaultCount(), 1);
        assertEq(factory.vaultOf(owner), address(vault));
    }

    function test_badLimitsRejected() public {
        vm.startPrank(owner);
        vm.expectRevert(NightVault.BadLimits.selector);
        vault.setLimits(NightVault.Limits(0, 100, 100));
        vm.expectRevert(NightVault.BadLimits.selector);
        vault.setLimits(NightVault.Limits(1, 0, 100));
        vm.expectRevert(NightVault.BadLimits.selector);
        vault.setLimits(NightVault.Limits(1, 100, 0));
        vm.expectRevert(NightVault.BadLimits.selector);
        vault.setLimits(NightVault.Limits(1, 100, 5_001));
        vm.stopPrank();
    }

    /// Opening and closing with no trade in between may only cost rounding dust.
    function testFuzz_roundTripKeepsValue(uint256 stockIn, uint256 usdcIn, int24 half) public {
        stockIn = bound(stockIn, 1e6, 10e8);
        usdcIn = bound(usdcIn, 1e6, 2_700e6);
        half = int24(bound(half, 1, 40)) * 10;
        vm.prank(owner);
        vault.deposit(stockIn, usdcIn);
        _open(half);
        vm.prank(agent);
        vault.close(0, 0, block.timestamp);
        assertApproxEqAbs(stock.balanceOf(address(vault)), stockIn, 2);
        assertApproxEqAbs(usdc.balanceOf(address(vault)), usdcIn, 2);
    }

    /// Whatever the owner's limits, an open that goes through is inside them.
    function testFuzz_openRespectsLimits(uint128 cap, int24 width, uint16 drift, int24 half, uint256 price) public {
        _deposit();
        NightVault.Limits memory l = NightVault.Limits(
            uint128(bound(cap, 1, 6_000e6)), int24(bound(width, 10, 2_000)), uint16(bound(drift, 1, 500))
        );
        vm.prank(owner);
        vault.setLimits(l);
        movePool(bound(price, PRICE * 94 / 100, PRICE * 106 / 100));
        NightVault.OpenParams memory p = openParams(int24(bound(half, 1, 120)) * 10);
        uint256 usdcBefore = usdc.balanceOf(address(vault));
        uint256 stockBefore = stock.balanceOf(address(vault));
        vm.prank(agent);
        try vault.open(p) {
            uint256 used = usdcBefore - usdc.balanceOf(address(vault)) + (stockBefore - stock.balanceOf(address(vault)))
                * PRICE / 1e10;
            assertLe(used, l.capUsdc);
            assertLe(p.tickUpper - p.tickLower, l.maxWidth);
        } catch {}
    }
}

contract NightVaultStockFirstTest is NightVaultTest {
    function setUp() public {
        deployAll(true);
    }
}

contract NightVaultUsdcFirstTest is NightVaultTest {
    function setUp() public {
        deployAll(false);
    }
}
