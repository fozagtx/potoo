// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

/// @dev The part of a Chainlink feed the vault reads.
interface IFeed {
    function decimals() external view returns (uint8);
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80);
}
