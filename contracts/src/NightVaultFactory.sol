// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";
import {NightVault} from "./NightVault.sol";

/// @notice Makes one NightVault per person.
contract NightVaultFactory {
    address public immutable implementation;
    mapping(address owner => address vault) public vaultOf;
    address[] public vaults;

    event VaultCreated(address indexed owner, address vault);

    error AlreadyHasVault();

    constructor(address implementation_) {
        implementation = implementation_;
    }

    function createVault(address agent, NightVault.Limits calldata limits) external returns (address vault) {
        if (vaultOf[msg.sender] != address(0)) revert AlreadyHasVault();
        vault = Clones.clone(implementation);
        vaultOf[msg.sender] = vault;
        vaults.push(vault);
        NightVault(vault).initialize(msg.sender, agent, limits);
        emit VaultCreated(msg.sender, vault);
    }

    function vaultCount() external view returns (uint256) {
        return vaults.length;
    }
}
