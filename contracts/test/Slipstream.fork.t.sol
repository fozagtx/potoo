// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {NightVault} from "../src/NightVault.sol";
import {NightVaultFactory} from "../src/NightVaultFactory.sol";
import {NightVaultSlipstream} from "../src/NightVaultSlipstream.sol";
import {IFeed} from "../src/interfaces/IFeed.sol";
import {IPool} from "../src/interfaces/IPool.sol";
import {IPositionManager} from "../src/interfaces/IPositionManager.sol";

/// @dev The real Aerodrome pool, the real GOOGLc token and the real Chainlink feed, on a fork of Base mainnet.
/// Needs BASE_RPC_URL from ../.env. Run with: FORK=1 forge test --match-contract SlipstreamFork
contract SlipstreamForkTest is Test {
    IPool constant POOL = IPool(0xB1987CAD1682841b4b641d50E520777eC5Ab5542);
    IPositionManager constant MANAGER = IPositionManager(0xe1f8cd9AC4e4A65F54f38a5CdAfCA44f6dD68b53);
    IFeed constant FEED = IFeed(0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2);
    IERC20 constant STOCK = IERC20(0xb2000000000000000000002D0BA3164cc74f58B7);
    IERC20 constant USDC = IERC20(0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913);

    function test_openCollectCloseAndExitOnAerodrome() public {
        if (!vm.envOr("FORK", false)) vm.skip(true, "set FORK=1 to use the public RPC");
        vm.createSelectFork("base");
        address owner = makeAddr("owner");
        address agent = makeAddr("agent");

        NightVaultFactory factory =
            new NightVaultFactory(address(new NightVaultSlipstream(POOL, MANAGER, FEED, STOCK, USDC)));
        vm.prank(owner);
        NightVault vault = NightVault(factory.createVault(agent, NightVault.Limits(50e6, 800, 500)));

        // The pool itself is the nearest holder of both real tokens.
        vm.startPrank(address(POOL));
        STOCK.transfer(owner, 5e6);
        USDC.transfer(owner, 15e6);
        vm.stopPrank();
        uint256 stockStart = STOCK.balanceOf(owner);
        uint256 usdcStart = USDC.balanceOf(owner);

        vm.startPrank(owner);
        STOCK.approve(address(vault), stockStart);
        USDC.approve(address(vault), usdcStart);
        vault.deposit(stockStart, usdcStart);
        vm.stopPrank();

        (, int24 tick) = POOL.slot0();
        int24 mid = tick / 10 * 10;
        vm.startPrank(agent);
        vault.open(NightVault.OpenParams(mid - 200, mid + 200, usdcStart, stockStart, 0, 0, block.timestamp));
        assertEq(MANAGER.ownerOf(vault.tokenId()), address(vault));
        vault.collect();
        vault.close(0, 0, block.timestamp);
        assertEq(vault.tokenId(), 0);
        vault.open(NightVault.OpenParams(mid - 400, mid + 400, usdcStart - 2, stockStart - 2, 0, 0, block.timestamp));
        vm.stopPrank();

        vm.prank(owner);
        vault.exit(0, 0, block.timestamp);
        assertApproxEqAbs(STOCK.balanceOf(owner), stockStart, 4);
        assertApproxEqAbs(USDC.balanceOf(owner), usdcStart, 4);
        assertEq(STOCK.balanceOf(agent) + USDC.balanceOf(agent), 0);
    }
}
