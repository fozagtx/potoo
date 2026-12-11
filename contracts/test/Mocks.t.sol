// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {Test} from "forge-std/Test.sol";
import {MockAggregator} from "../src/mocks/MockAggregator.sol";
import {MockB20} from "../src/mocks/MockB20.sol";
import {TestToken} from "../src/mocks/TestToken.sol";

contract MocksTest is Test {
    address keeper = makeAddr("keeper");
    MockB20 stock = new MockB20("TEST Alphabet", "tGOOGLc", keeper);
    MockAggregator feed = new MockAggregator("TEST GOOGL", keeper);

    function test_faucetOncePerHour() public {
        stock.claim();
        assertEq(stock.balanceOf(address(this)), 4e8);
        vm.expectRevert(abi.encodeWithSelector(TestToken.ClaimedRecently.selector, block.timestamp + 1 hours));
        stock.claim();
        skip(1 hours);
        stock.claim();
        assertEq(stock.balanceOf(address(this)), 8e8);
    }

    function test_multiplierChangesAtItsTimeAndBalancesDoNot() public {
        stock.claim();
        assertEq(stock.effectiveAt(), 0);
        vm.prank(keeper);
        stock.scheduleMultiplier(2e18, block.timestamp + 1 days);
        assertEq(stock.uiMultiplier(), 1e18);
        assertEq(stock.newUIMultiplier(), 2e18);
        skip(1 days);
        assertEq(stock.uiMultiplier(), 2e18);
        assertEq(stock.balanceOf(address(this)), 4e8);
    }

    function test_pauseStopsTransfers() public {
        stock.claim();
        vm.prank(keeper);
        stock.setPaused(0, true);
        vm.expectRevert(MockB20.TransfersPaused.selector);
        stock.transfer(keeper, 1);
    }

    function test_onlyOperatorsMintAndSetPrices() public {
        vm.startPrank(makeAddr("stranger"));
        vm.expectRevert(TestToken.NotOperator.selector);
        stock.mint(address(1), 1);
        vm.expectRevert(TestToken.NotOperator.selector);
        stock.setPaused(0, true);
        vm.expectRevert(MockAggregator.NotOperator.selector);
        feed.setAnswer(1, 1);
        vm.stopPrank();
        vm.prank(keeper);
        feed.setAnswer(5, 1);
        (, int256 answer,, uint256 updatedAt,) = feed.latestRoundData();
        assertEq(answer, 5);
        assertEq(updatedAt, 1);
    }
}
