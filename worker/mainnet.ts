import { createPublicClient, http } from "viem"
import { base } from "viem/chains"

import { feedAbi, poolAbi, tokenAbi } from "../lib/abi"
import { poolPrice } from "../lib/night/lp"
import { MAINNET } from "../lib/night/mainnet"
import type { Moment } from "../lib/night/simulate"

/** What decisions are made from: the real feed, pool and stock token on Base mainnet. */
export type Market = Moment & { answer: bigint; newMultiplier: bigint }

export async function readMainnet(): Promise<Market> {
  const client = createPublicClient({ chain: base, transport: http(process.env.BASE_RPC_URL, { retryCount: 5, retryDelay: 1000 }) })
  const token = { address: MAINNET.token, abi: tokenAbi } as const
  const [round, slot0, effectiveAt, newMultiplier, paused] = await client.multicall({
    allowFailure: false,
    contracts: [
      { address: MAINNET.feed, abi: feedAbi, functionName: "latestRoundData" },
      { address: MAINNET.pool, abi: poolAbi, functionName: "slot0" },
      { ...token, functionName: "effectiveAt" },
      { ...token, functionName: "newUIMultiplier" },
      { ...token, functionName: "isPaused", args: [0] }, // 0 is transfers
    ],
  })
  if (round[1] <= 0n) throw new Error("The mainnet feed returned no price")
  return {
    now: Math.floor(Date.now() / 1000),
    answer: round[1],
    feedPrice: Number(round[1]) / 1e8,
    feedUpdatedAt: Number(round[3]),
    poolPrice: poolPrice(slot0[0], false), // USDC is token0 on mainnet
    effectiveAt: Number(effectiveAt),
    newMultiplier,
    paused,
  }
}
