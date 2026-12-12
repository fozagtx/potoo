// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {NightVault} from "./NightVault.sol";
import {IFeed} from "./interfaces/IFeed.sol";
import {IPool} from "./interfaces/IPool.sol";
import {IPositionManager, IUniswapMint} from "./interfaces/IPositionManager.sol";

/// @notice NightVault for a Uniswap V3 pool. Used on Base Sepolia.
contract NightVaultUniswap is NightVault {
    uint24 private immutable fee;

    constructor(IPool pool_, IPositionManager manager_, IFeed feed_, IERC20 stock_, IERC20 usdc_)
        NightVault(pool_, manager_, feed_, stock_, usdc_)
    {
        fee = pool_.fee();
    }

    function _mint(address token0, address token1, OpenParams calldata p)
        internal
        override
        returns (uint256 id, uint256 amount0, uint256 amount1)
    {
        (id,, amount0, amount1) = IUniswapMint(address(positionManager))
            .mint(
                IUniswapMint.MintParams({
                    token0: token0,
                    token1: token1,
                    fee: fee,
                    tickLower: p.tickLower,
                    tickUpper: p.tickUpper,
                    amount0Desired: p.amount0Desired,
                    amount1Desired: p.amount1Desired,
                    amount0Min: p.amount0Min,
                    amount1Min: p.amount1Min,
                    recipient: address(this),
                    deadline: p.deadline
                })
            );
    }
}
