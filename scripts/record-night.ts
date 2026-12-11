/**
 * Records one real night from Base mainnet: every feed round and every swap in the GOOGLc/USDC pool.
 * Usage: bun scripts/record-night.ts 2026-12-10 2026-12-11
 */
import { createPublicClient, http, parseAbi, parseAbiItem } from "viem"
import { base } from "viem/chains"

import { nyTime, sessionOn } from "../lib/night/market"
import { MAINNET } from "../lib/night/mainnet"

const [closeDay, openDay] = process.argv.slice(2)
const from = sessionOn(closeDay)?.close
const to = sessionOn(openDay)?.open
if (!from || !to) throw new Error("Give the trading day that closed and the one that opened next, as YYYY-MM-DD")

const client = createPublicClient({ chain: base, transport: http(process.env.BASE_RPC_URL, { retryCount: 0 }) })
// The official public RPC refuses eth_getLogs, so logs come from a second public endpoint.
const logsClient = createPublicClient({ chain: base, transport: http(process.env.BASE_LOGS_RPC_URL ?? "https://base-rpc.publicnode.com", { retryCount: 0 }) })
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The public RPC refuses bursts, so wait and try again. */
async function patient<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn()
    } catch (error) {
      if (attempt === 40) throw error
      await sleep(1000 + Math.random() * 2000)
    }
  }
}

async function blockAt(timestamp: number) {
  const latest = await patient(() => client.getBlock())
  let lo = latest.number - 2_000_000n // Base makes about five blocks a second
  let hi = latest.number
  while (hi - lo > 1n) {
    const mid = (lo + hi) / 2n
    const block = await patient(() => client.getBlock({ blockNumber: mid }))
    if (Number(block.timestamp) <= timestamp) lo = mid
    else hi = mid
    await sleep(400)
  }
  const found = Number((await patient(() => client.getBlock({ blockNumber: lo }))).timestamp)
  if (Math.abs(found - timestamp) > 5) throw new Error(`Block search missed ${timestamp}: found ${found}`)
  return { number: lo, timestamp: found }
}

const first = await blockAt(from)
const last = await blockAt(to + 15 * 60) // a little past the open, to see the first moves
console.log("blocks", first, last)

const poolAbi = parseAbi([
  "function slot0() view returns (uint160, int24, uint16, uint16, uint16, bool)",
  "function liquidity() view returns (uint128)",
  "function fee() view returns (uint24)",
  "function unstakedFee() view returns (uint24)",
])
const feedAbi = parseAbi([
  "function latestRoundData() view returns (uint80, int256, uint256, uint256, uint80)",
  "function getRoundData(uint80) view returns (uint80, int256, uint256, uint256, uint80)",
])
const tokenAbi = parseAbi(["function uiMultiplier() view returns (uint256)", "function effectiveAt() view returns (uint256)"])

// Rounds, walking back from the newest until we pass the close.
const rounds: { roundId: string; answer: string; updatedAt: number }[] = []
let [id, answer, , updatedAt] = await patient(() => client.readContract({ address: MAINNET.feed, abi: feedAbi, functionName: "latestRoundData" }))
for (;;) {
  if (Number(updatedAt) <= last.timestamp) rounds.unshift({ roundId: String(id), answer: String(answer), updatedAt: Number(updatedAt) })
  if (Number(updatedAt) <= first.timestamp) break
  const prev = id - 1n
  ;[id, answer, , updatedAt] = await patient(() => client.readContract({ address: MAINNET.feed, abi: feedAbi, functionName: "getRoundData", args: [prev] }))
  await sleep(400)
}
console.log("rounds", rounds.length)

const swapEvent = parseAbiItem("event Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick)")
const raw = []
for (let b = first.number + 1n; b <= last.number; b += 10_000n) {
  const end = b + 9_999n > last.number ? last.number : b + 9_999n
  const logs = await patient(() => logsClient.getLogs({ address: MAINNET.pool, event: swapEvent, fromBlock: b, toBlock: end, strict: true }))
  raw.push(...logs)
  process.stdout.write(`\rswaps ${raw.length} (block ${end})   `)
  await sleep(300)
}
console.log()

// Logs carry no timestamp, so anchor every 2,500 blocks and interpolate between anchors.
const anchors: { number: bigint; timestamp: number }[] = [first]
for (let b = first.number + 2500n; b < last.number; b += 2500n) {
  anchors.push({ number: b, timestamp: Number((await patient(() => client.getBlock({ blockNumber: b }))).timestamp) })
  await sleep(400)
}
anchors.push(last)
const timeOf = (n: bigint) => {
  const i = Math.max(1, anchors.findIndex((a) => a.number >= n))
  const [a, b] = [anchors[i - 1], anchors[i]]
  return Math.round(a.timestamp + (Number(n - a.number) / Number(b.number - a.number)) * (b.timestamp - a.timestamp))
}

const at = { blockNumber: first.number }
const read = <T,>(address: `0x${string}`, abi: typeof poolAbi | typeof tokenAbi, functionName: string, opts: object = at) =>
  patient(() => client.readContract({ address, abi, functionName, ...opts } as never)) as Promise<T>
const slot0 = await read<readonly [bigint, number]>(MAINNET.pool, poolAbi, "slot0")
const night = {
  label: "What Potoo's rules would have done. These are recorded prices, not Potoo trades.",
  symbol: "GOOGLc",
  chainId: 8453,
  pool: MAINNET.pool,
  feed: MAINNET.feed,
  token: MAINNET.token,
  fromBlock: Number(first.number),
  toBlock: Number(last.number),
  close: from,
  open: to,
  end: last.timestamp,
  timeNote: "Swap times are interpolated between block timestamps read every 2,500 blocks.",
  fee: await read<number>(MAINNET.pool, poolAbi, "fee"),
  unstakedFee: await read<number>(MAINNET.pool, poolAbi, "unstakedFee"),
  multiplierAtClose: String(await read<bigint>(MAINNET.token, tokenAbi, "uiMultiplier")),
  effectiveAtClose: Number(await read<bigint>(MAINNET.token, tokenAbi, "effectiveAt")),
  effectiveAtEnd: Number(await read<bigint>(MAINNET.token, tokenAbi, "effectiveAt", { blockNumber: last.number })),
  start: { sqrtPriceX96: String(slot0[0]), tick: slot0[1], liquidity: String(await read<bigint>(MAINNET.pool, poolAbi, "liquidity")) },
  rounds,
  // [time, block, usdc in/out (6 decimals), stock in/out (8 decimals), tick, active liquidity]
  swaps: raw.map((l) => [timeOf(l.blockNumber), Number(l.blockNumber), Number(l.args.amount0), Number(l.args.amount1), l.args.tick, Number(l.args.liquidity)]),
}
const file = new URL(`../data/night-${openDay}.json`, import.meta.url).pathname
await Bun.write(file, JSON.stringify(night).replaceAll("],[", "],\n["))
console.log("saved", file, night.swaps.length, "swaps, close", nyTime(from), "open", nyTime(to))
