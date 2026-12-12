import { maxUint128, type Address, type PublicClient } from "viem"

import { feedAbi, poolAbi, positionManagerAbi, tokenAbi, vaultAbi } from "../abi"
import type { Contracts } from "../contracts"
import type { Holdings, Position } from "./log"
import { amountsAt, fromPoolTicks, poolPrice, RAW_LIQUIDITY, type Amounts } from "./lp"
import type { Limits } from "./rules"

export const STOCK_UNIT = 1e8
export const USDC_UNIT = 1e6

export type VaultState = {
  address: Address
  owner: Address
  agent: Address
  limits: Limits
  stockIsToken0: boolean
  holdings: Holdings
  poolPrice: number
  feedPrice: number
}

/** Everything the app and the worker need to know about one vault, at one block. */
export async function readVault(client: PublicClient, c: Contracts, address: Address, blockNumber?: bigint): Promise<VaultState> {
  const vault = { address, abi: vaultAbi } as const
  const [owner, agent, limits, tokenId, stockIsToken0, stock, usdc, slot0, round] = await client.multicall({
    allowFailure: false,
    blockNumber,
    contracts: [
      { ...vault, functionName: "owner" },
      { ...vault, functionName: "agent" },
      { ...vault, functionName: "limits" },
      { ...vault, functionName: "tokenId" },
      { ...vault, functionName: "stockIsToken0" },
      { address: c.stock, abi: tokenAbi, functionName: "balanceOf", args: [address] },
      { address: c.usdc, abi: tokenAbi, functionName: "balanceOf", args: [address] },
      { address: c.pool, abi: poolAbi, functionName: "slot0" },
      { address: c.feed, abi: feedAbi, functionName: "latestRoundData" },
    ],
  })
  const units = (a0: bigint, a1: bigint) =>
    stockIsToken0
      ? { stock: Number(a0) / STOCK_UNIT, usdc: Number(a1) / USDC_UNIT }
      : { stock: Number(a1) / STOCK_UNIT, usdc: Number(a0) / USDC_UNIT }

  let position: Holdings["position"] = null
  if (tokenId > 0n) {
    const manager = { address: c.positionManager, abi: positionManagerAbi } as const
    const [p, owed] = await Promise.all([
      client.readContract({ ...manager, functionName: "positions", args: [tokenId], blockNumber }),
      // Asking the manager to collect, without sending it, is the exact way to see unclaimed fees.
      client.simulateContract({ ...manager, functionName: "collect", args: [{ tokenId, recipient: address, amount0Max: maxUint128, amount1Max: maxUint128 }], account: address, blockNumber }),
    ])
    position = {
      ...fromPoolTicks(p[5], p[6], stockIsToken0),
      id: String(tokenId),
      liquidity: Number(p[7]) / RAW_LIQUIDITY,
      fees: units(owed.result[0], owed.result[1]),
    }
  }
  return {
    address, owner, agent, stockIsToken0,
    limits: { capUsd: Number(limits[0]) / USDC_UNIT, maxWidth: limits[1], maxDriftBps: limits[2] },
    holdings: { idle: { stock: Number(stock) / STOCK_UNIT, usdc: Number(usdc) / USDC_UNIT }, position },
    poolPrice: poolPrice(slot0[0], stockIsToken0),
    feedPrice: Number(round[1]) / 1e8,
  }
}

/** Whole tokens to raw units, in the pool's order. */
export const raw = (tokens: Amounts, stockIsToken0: boolean): [bigint, bigint] => {
  const stock = BigInt(Math.max(0, Math.floor(tokens.stock * STOCK_UNIT)))
  const usdc = BigInt(Math.max(0, Math.floor(tokens.usdc * USDC_UNIT)))
  return stockIsToken0 ? [stock, usdc] : [usdc, stock]
}

/** The least of each token we accept, if the price slips either way. */
export function minimums(at: (price: number) => Amounts, price: number, slippage: number): Amounts {
  const [low, high] = [at(price * (1 - slippage)), at(price * (1 + slippage))]
  // Two raw units of slack, because the pool rounds in its own favour.
  return { stock: Math.min(low.stock, high.stock) - 2 / STOCK_UNIT, usdc: Math.min(low.usdc, high.usdc) - 2 / USDC_UNIT }
}

/** The least a position should return when it is closed. */
export const closeMinimums = (position: Position, vault: VaultState, slippage: number) =>
  raw(minimums((p) => amountsAt(position.liquidity, position, p), vault.poolPrice, slippage), vault.stockIsToken0)
