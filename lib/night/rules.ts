import { holds, rangeAround, type Range } from "./lp"
import { lastClose, marketPhase, nextOpen, nyTime } from "./market"

/** What the owner set on their vault. */
export type Limits = { capUsd: number; maxWidth: number; maxDriftBps: number }

export type State = "open" | "closed" | "preopen" | "drift" | "change"
export type Action = "hold" | "open" | "move" | "close"

export type RuleInput = {
  now: number
  feedPrice: number
  poolPrice: number
  /** effectiveAt on the stock token: in the future means a split or dividend is coming. */
  effectiveAt: number
  paused: boolean
  position: Range | null
  /** When the rules last pulled out because of drift, or null. */
  driftPulledAt: number | null
  limits: Limits
}

export type Decision = { state: State; action: Action; range: Range | null; reason: string }

/** Half widths in ticks; 100 ticks is about 1%. */
const OPEN_HALF = 100
const PRE_OPEN_HALF = 200
const CLOSED_HALF = [
  { hours: 24, half: 600 },
  { hours: 6, half: 400 },
  { hours: 2, half: 250 },
  { hours: 0, half: 150 },
]

const percent = (bps: number) => `${(bps / 100).toFixed(2)}%`

export const driftBps = (poolPrice: number, feedPrice: number) => (poolPrice / feedPrice - 1) * 10_000

/**
 * Potoo's whole judgement. Same input, same answer: no model, no clock, no network.
 * The order matters: a token change beats drift, drift beats the pre-open, and the rest is open or closed.
 */
export function decide(input: RuleInput): Decision {
  const { now, feedPrice, poolPrice, position, limits } = input
  const out = (state: State, reason: string): Decision => ({ state, action: position ? "close" : "hold", range: null, reason })

  if (input.paused) return out("change", "The stock token is paused, so Potoo stays out of the pool.")
  if (input.effectiveAt > now) {
    return out("change", `A split or dividend takes effect at ${nyTime(input.effectiveAt)} New York time, so Potoo stays out until it has passed.`)
  }

  const drift = driftBps(poolPrice, feedPrice)
  if (Math.abs(drift) > limits.maxDriftBps) {
    return out("drift", `The pool is ${percent(Math.abs(drift))} ${drift > 0 ? "above" : "below"} the feed, past your ${percent(limits.maxDriftBps)} limit.`)
  }
  if (input.driftPulledAt !== null && now < nextOpen(input.driftPulledAt)) {
    return out("drift", "Potoo pulled out because of drift, and stays out until the next open.")
  }

  const state = marketPhase(now)
  if (state === "open") {
    return place(input, state, feedPrice, OPEN_HALF, "The market is open, so the range is tight around the feed price.")
  }
  if (state === "preopen") {
    return place(input, state, poolPrice, PRE_OPEN_HALF, "The market opens soon, so the range is centred on the latest pool price.")
  }
  const hours = (now - lastClose(now)) / 3600
  const step = CLOSED_HALF.find((s) => hours >= s.hours)!
  return place(input, state, feedPrice, step.half, `The market ${hours < 1 ? "has just closed" : `closed ${Math.floor(hours)}h ago`}, so the range is wider around the latest feed price.`)
}

/** Pick the range for a state, and only move when the one we have no longer fits it. */
function place({ poolPrice, position, limits }: RuleInput, state: State, centre: number, wanted: number, why: string): Decision {
  const widest = Math.floor(limits.maxWidth / 20) * 10
  const half = Math.min(wanted, widest)
  let target = rangeAround(centre, half)
  // The pool can sit a little off the feed. Stretch to reach it, inside the owner's width.
  for (let h = half + 50; !holds(target, poolPrice) && h <= widest; h += 50) target = rangeAround(centre, h)
  if (!holds(target, poolPrice)) {
    return { state, action: position ? "close" : "hold", range: null, reason: "No range inside your width limit reaches the pool price, so Potoo stays out." }
  }
  if (!position) return { state, action: "open", range: target, reason: why }

  const width = position.hi - position.lo
  const targetWidth = target.hi - target.lo
  const offCentre = Math.abs(position.lo + position.hi - target.lo - target.hi) / 2
  const move =
    !holds(position, poolPrice) ||
    width > limits.maxWidth ||
    width < 2 * half ||
    offCentre > half / 2 ||
    (state !== "closed" && width > targetWidth * 1.5) // while closed, ranges only ever widen
  return { state, action: move ? "move" : "hold", range: move ? target : position, reason: move ? why : "The range still fits, so nothing needed to change." }
}
