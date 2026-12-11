// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {TestToken} from "./TestToken.sol";

/// @notice TEST stand-in for a Coinbase tokenized stock. It has no value and represents no share.
/// Like the real token, balances never change when the multiplier does.
contract MockB20 is TestToken {
    uint8 public constant TRANSFER = 0;

    uint256 private _multiplier = 1e18;
    uint256 private _newMultiplier = 1e18;
    /// @notice When the new multiplier starts, or 0 when none has been scheduled.
    uint256 public effectiveAt;
    mapping(uint8 feature => bool) public isPaused;

    event MultiplierScheduled(uint256 newMultiplier, uint256 effectiveAt);
    event PauseChanged(uint8 feature, bool paused);

    error TransfersPaused();
    error BadMultiplier();

    constructor(string memory name_, string memory symbol_, address keeper)
        TestToken(name_, symbol_, 8, 4e8, keeper)
    {}

    function uiMultiplier() public view returns (uint256) {
        return block.timestamp >= effectiveAt ? _newMultiplier : _multiplier;
    }

    function newUIMultiplier() external view returns (uint256) {
        return _newMultiplier;
    }

    function scheduleMultiplier(uint256 newMultiplier, uint256 at) external onlyOperator {
        if (newMultiplier == 0) revert BadMultiplier();
        _multiplier = uiMultiplier();
        _newMultiplier = newMultiplier;
        effectiveAt = at;
        emit MultiplierScheduled(newMultiplier, at);
    }

    function setPaused(uint8 feature, bool paused) external onlyOperator {
        isPaused[feature] = paused;
        emit PauseChanged(feature, paused);
    }

    function _update(address from, address to, uint256 value) internal override {
        if (isPaused[TRANSFER] && from != address(0)) revert TransfersPaused();
        super._update(from, to, value);
    }
}
