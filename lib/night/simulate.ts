import type { Holdings, LogEntry } from "./log"
import { add, amountsAt, liquidityFor, minus, rangeAround, valueOf, type Amounts, type Range } from "./lp"
import { decide, type Limits } from "./rules"

export type Moment = { now: number; feedPrice: number; feedUpdatedAt: number; poolPrice: number; effectiveAt: number; paused: boolean }
/** Fees a position would have earned between two moments. */
export type FeeModel = (from: Moment, to: Moment, position: Range & { liquidity: number }) => Amounts

const NOTHING: Amounts = { stock: 0, usdc: 0 }

/** Half the money in stock, half in dollars, at a price. */
export const evenSplit = (usd: number, price: number): Amounts => ({ stock: usd / 2 / price, usdc: usd / 2 })

function openAt(idle: Amounts, range: Range, price: number, capUsd: number, id: string): Holdings {
  let liquidity = liquidityFor(idle, range, price)
  const value = valueOf(amountsAt(liquidity, range, price), price)
  if (value > capUsd) liquidity *= capUsd / value
  return { idle: minus(idle, amountsAt(liquidity, range, price)), position: { ...range, id, liquidity, fees: NOTHING } }
}

/** Runs the real rules over a list of moments, with a made-up position. No gas, and our trades move nobody else. */
export function runPotoo(moments: Moment[], limits: Limits, start: Amounts, feesFor: FeeModel): LogEntry[] {
  let holdings: Holdings = { idle: start, position: null }
  let driftPulledAt: number | null = null
  return moments.map((m, i) => {
    if (holdings.position && i > 0) {
      const position = holdings.position
      holdings = { ...holdings, position: { ...position, fees: add(position.fees, feesFor(moments[i - 1], m, position)) } }
    }
    const before = holdings
    const decision = decide({ ...m, position: before.position, driftPulledAt, limits })
    let collected = NOTHING
    if (before.position && (decision.action === "close" || decision.action === "move")) {
      collected = before.position.fees
      holdings = { idle: add(add(before.idle, amountsAt(before.position.liquidity, before.position, m.poolPrice)), collected), position: null }
      if (decision.state === "drift") driftPulledAt = m.now
    }
    if (decision.range && (decision.action === "open" || decision.action === "move")) {
      holdings = openAt(holdings.idle, decision.range, m.poolPrice, limits.capUsd, String(i))
    }
    return {
      at: m.now, state: decision.state, action: decision.action, reason: decision.reason, status: "done", txs: [],
      feedPrice: m.feedPrice, feedUpdatedAt: m.feedUpdatedAt, poolPrice: m.poolPrice, range: decision.range, before, after: holdings, collected,
    }
  })
}

/** The same money, put in a tight range at the start and left alone. */
export function runUnattended(moments: Moment[], half: number, capUsd: number, start: Amounts, feesFor: FeeModel): LogEntry[] {
  let holdings: Holdings = { idle: start, position: null }
  return moments.map((m, i) => {
    const before = holdings
    if (i === 0) holdings = openAt(start, rangeAround(m.poolPrice, half), m.poolPrice, capUsd, "left alone")
    else if (holdings.position) {
      const position = holdings.position
      holdings = { ...holdings, position: { ...position, fees: add(position.fees, feesFor(moments[i - 1], m, position)) } }
    }
    return {
      at: m.now, state: "closed", action: i === 0 ? "open" : "hold", reason: "Left alone.", status: "done", txs: [],
      feedPrice: m.feedPrice, feedUpdatedAt: m.feedUpdatedAt, poolPrice: m.poolPrice, range: holdings.position, before, after: holdings, collected: NOTHING,
    }
  })
}
