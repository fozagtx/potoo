import { add, priceAt, RAW_LIQUIDITY, type Amounts } from "./lp"
import type { FeeModel, Moment } from "./simulate"

/** A night saved by scripts/record-night.ts. Swaps are [time, block, USDC, stock, tick, liquidity], signed as the pool saw them. */
export type Recording = {
  symbol: string
  pool: string
  feed: string
  fromBlock: number
  toBlock: number
  close: number
  open: number
  end: number
  fee: number
  unstakedFee: number
  effectiveAtClose: number
  effectiveAtEnd: number
  start: { tick: number }
  rounds: { roundId: string; answer: string; updatedAt: number }[]
  swaps: number[][]
}

export const TICK_SECONDS = 5 * 60

/** On Base mainnet the stock is token1, so dollars per stock run against the pool tick. */
const poolPriceAtTick = (tick: number) => priceAt(-tick)

/** The prices the worker would have seen every five minutes. */
export function momentsOf(r: Recording): Moment[] {
  const moments: Moment[] = []
  let round = 0
  let swap = -1
  for (let now = r.close; now <= r.end; now += TICK_SECONDS) {
    while (round + 1 < r.rounds.length && r.rounds[round + 1].updatedAt <= now) round++
    while (swap + 1 < r.swaps.length && r.swaps[swap + 1][0] <= now) swap++
    moments.push({
      now,
      feedPrice: Number(r.rounds[round].answer) / 1e8,
      feedUpdatedAt: r.rounds[round].updatedAt,
      poolPrice: poolPriceAtTick(swap < 0 ? r.start.tick : r.swaps[swap][4]),
      effectiveAt: r.effectiveAtEnd,
      paused: false,
    })
  }
  return moments
}

/**
 * Our share of each recorded swap's fee, as if our liquidity had sat beside the real liquidity.
 * A swap counts when it ended inside our range. Real fees would differ, because our money would have changed the trades.
 */
export function recordedFees(r: Recording): FeeModel {
  const rate = (r.fee / 1e6) * (1 - r.unstakedFee / 1e6)
  return (from, to, position) => {
    let fees: Amounts = { stock: 0, usdc: 0 }
    for (const [time, , usdc, stock, tick, liquidity] of r.swaps) {
      if (time <= from.now || time > to.now) continue
      if (-tick < position.lo || -tick >= position.hi) continue
      const share = position.liquidity / (position.liquidity + liquidity / RAW_LIQUIDITY)
      fees = add(fees, { usdc: (Math.max(usdc, 0) / 1e6) * rate * share, stock: (Math.max(stock, 0) / 1e8) * rate * share })
    }
    return fees
  }
}

export const tradedUsd = (r: Recording) => r.swaps.reduce((sum, s) => sum + Math.abs(s[2]) / 1e6, 0)
export const averageLiquidity = (r: Recording) => r.swaps.reduce((sum, s) => sum + s[5], 0) / r.swaps.length / RAW_LIQUIDITY
