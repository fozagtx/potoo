// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {TestToken} from "./TestToken.sol";

/// @notice TEST dollars with no value.
contract MockUSDC is TestToken {
    constructor(address keeper) TestToken("Test USD Coin", "tUSDC", 6, 1_000e6, keeper) {}
}
