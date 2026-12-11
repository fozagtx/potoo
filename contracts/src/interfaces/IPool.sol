// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

/// @dev The parts of a concentrated liquidity pool that Uniswap V3 and Aerodrome Slipstream share.
/// slot0 has more fields on both; only the first two are read, and they are the same on both.
interface IPool {
    function token0() external view returns (address);
    function token1() external view returns (address);
    function fee() external view returns (uint24);
    function tickSpacing() external view returns (int24);
    function slot0() external view returns (uint160 sqrtPriceX96, int24 tick);
}
