import { add, amountsAt, minus, valueOf, type Amounts, type Range } from "./lp"
import type { Action, State } from "./rules"

export type Position = Range & { id: string; liquidity: number; fees: Amounts }
/** Everything a vault holds at one moment. */
export type Holdings = { idle: Amounts; position: Position | null }

/** One visit by the worker, or one step of a replay. Every number in a report comes from these. */
export type LogEntry = {
  at: number
  state: State
  action: Action
  reason: string
  status: "done" | "failed"
  error?: string
  txs: { what: string; hash: string }[]
  feedPrice: number
  feedUpdatedAt: number
  poolPrice: number
  range: Range | null
  before: Holdings
  after: Holdings
  collected: Amounts
}

const NOTHING: Amounts = { stock: 0, usdc: 0 }

/** Idle tokens plus whatever the position would return at this price, without its fees. */
export const tokensIn = (h: Holdings, price: number) =>
  h.position ? add(h.idle, amountsAt(h.position.liquidity, h.position, price)) : h.idle

export type Report = {
  from: number
  to: number
  startValue: number
  endValue: number
  feesUsd: number
  /** Gain or loss from price moves, against simply holding the same tokens. Usually negative. */
  priceUsd: number
  netUsd: number
  holdValue: number
  moves: LogEntry[]
  failed: number
  checks: number
}

/** Adds up a night. The owner can deposit or withdraw mid-night, so those are moved into the holding side too. */
export function buildReport(entries: LogEntry[]): Report | null {
  if (entries.length === 0) return null
  const first = entries[0]
  const last = entries[entries.length - 1]
  const price = last.poolPrice

  let held = tokensIn(first.before, first.poolPrice)
  let fees = minus(last.after.position?.fees ?? NOTHING, first.before.position?.fees ?? NOTHING)
  entries.forEach((entry, i) => {
    fees = add(fees, entry.collected)
    const next = entries[i + 1]
    if (next) held = add(held, minus(tokensIn(next.before, next.poolPrice), tokensIn(entry.after, next.poolPrice)))
  })

  // Collected fees already sit in the idle tokens; fees still in the pool do not.
  const end = add(tokensIn(last.after, price), minus(last.after.position?.fees ?? NOTHING, first.before.position?.fees ?? NOTHING))
  const holdValue = valueOf(held, price)
  const endValue = valueOf(end, price)
  const feesUsd = valueOf(fees, price)
  return {
    from: first.at,
    to: last.at,
    startValue: valueOf(tokensIn(first.before, first.poolPrice), first.poolPrice),
    endValue,
    holdValue,
    feesUsd,
    priceUsd: endValue - holdValue - feesUsd,
    netUsd: endValue - holdValue,
    moves: entries.filter((e) => e.action !== "hold"),
    failed: entries.filter((e) => e.status === "failed").length,
    checks: entries.length,
  }
}
