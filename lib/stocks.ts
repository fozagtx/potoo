import { createPublicClient, http, parseAbi } from "viem"
import { base } from "viem/chains"
import { cacheLife } from "next/cache"

import { STOCKS } from "@/lib/stock-list"

export { STOCKS }

const abi = parseAbi([
  "function latestRoundData() view returns (uint80, int256, uint256, uint256, uint80)",
  "function slot0() view returns (uint160, int24, uint16, uint16, uint16, bool)",
])

/** USDC (6 decimals) is token0 and the stock (8 decimals) token1 in all four pools. */
export function poolPriceUsd(sqrtPriceX96: bigint): number {
  const ratio = Number(sqrtPriceX96) / 2 ** 96
  return 100 / (ratio * ratio)
}

export type Quote = { symbol: string; name: string; feedUsd: number; feedUpdatedAt: number; poolUsd: number }

/** Live feed and pool prices, or null when the RPC can't be reached. Never falls back to made-up numbers. */
export async function getQuotes(): Promise<Quote[] | null> {
  "use cache"
  cacheLife("minutes")
  try {
    const client = createPublicClient({ chain: base, transport: http(process.env.BASE_RPC_URL) })
    const res = await client.multicall({
      allowFailure: false,
      contracts: STOCKS.flatMap((s) => [
        { address: s.feed, abi, functionName: "latestRoundData" } as const,
        { address: s.pool, abi, functionName: "slot0" } as const,
      ]),
    })
    return STOCKS.map((s, i) => {
      const round = res[i * 2] as readonly [bigint, bigint, bigint, bigint, bigint]
      const slot = res[i * 2 + 1] as readonly [bigint, ...unknown[]]
      return { symbol: s.symbol, name: s.name, feedUsd: Number(round[1]) / 1e8, feedUpdatedAt: Number(round[3]), poolUsd: poolPriceUsd(slot[0]) }
    })
  } catch (error) {
    console.error("Could not read Base mainnet prices", error)
    return null
  }
}
