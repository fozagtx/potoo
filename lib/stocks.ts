import { createPublicClient, http, parseAbi, type Address } from "viem"
import { base } from "viem/chains"
import { cacheLife } from "next/cache"

/** Base mainnet. Tokens and feeds from Coinbase's API; pools read from Aerodrome's factory on 2026-12-11. */
export const STOCKS = [
  { symbol: "NVDAc", name: "NVIDIA", token: "0xb20000000000000000000078ee7ce2fE4908108C", feed: "0x04689a41629776563E6822F76f2e57D148d28513", pool: "0x853F5f1B92b16714Fe6CDA67CAad0856B83C7ab9" },
  { symbol: "AAPLc", name: "Apple", token: "0xb200000000000000000000C2e324d24d7eEcd1fb", feed: "0x787f13dEa48Db0897CbCDD985de77809D837F988", pool: "0xA3b1E3f9747065e2073722Ff4c9027d3eA4994F0" },
  { symbol: "GOOGLc", name: "Alphabet", token: "0xb2000000000000000000002D0BA3164cc74f58B7", feed: "0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2", pool: "0xB1987CAD1682841b4b641d50E520777eC5Ab5542" },
  { symbol: "METAc", name: "Meta", token: "0xb2000000000000000000008bC8786B856E61707C", feed: "0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D", pool: "0xEAF57753BC382E0324a1D43F72E7027705a2273E" },
] as const satisfies readonly { symbol: string; name: string; token: Address; feed: Address; pool: Address }[]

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
