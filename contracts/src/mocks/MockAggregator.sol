// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {IFeed} from "../interfaces/IFeed.sol";

/// @notice TEST price feed. A keeper copies the Base mainnet Chainlink answer here. This is not Chainlink.
contract MockAggregator is IFeed {
    uint8 public constant decimals = 8;
    string public description;
    mapping(address => bool) public isOperator;

    uint80 private _roundId;
    int256 private _answer;
    uint256 private _updatedAt;

    event AnswerUpdated(int256 indexed current, uint256 indexed roundId, uint256 updatedAt);

    error NotOperator();
    error BadAnswer();

    constructor(string memory description_, address keeper) {
        description = description_;
        isOperator[msg.sender] = true;
        isOperator[keeper] = true;
    }

    /// @param updatedAt When the real feed last moved, so the test feed looks exactly as old.
    function setAnswer(int256 answer, uint256 updatedAt) external {
        if (!isOperator[msg.sender]) revert NotOperator();
        if (answer <= 0 || updatedAt > block.timestamp) revert BadAnswer();
        _roundId++;
        _answer = answer;
        _updatedAt = updatedAt;
        emit AnswerUpdated(answer, _roundId, updatedAt);
    }

    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80) {
        return (_roundId, _answer, _updatedAt, _updatedAt, _roundId);
    }
}
