import { buildReport } from "./log"
import { amountsAt, type Amounts } from "./lp"
import { lastClose, nextOpen } from "./market"
import type { Limits } from "./rules"
import { evenSplit, runPotoo, runUnattended, type FeeModel, type Moment } from "./simulate"

/** How the pool gets to its Monday price. Nobody knows this in advance, and it decides who does better. */
export type Path = "slow" | "sudden" | "return"
export type DrillInput = {
  friday: number
  price: number
  gapPercent: number
  path: Path
  usd: number
  limits: Limits
  /** What the pool trades in an hour, and the liquidity already in it. Both come from the recorded night. */
  hourlyVolume: number
  poolLiquidity: number
  feeRate: number
}

const STEP = 15 * 60
const UNATTENDED_HALF = 100

/** A made-up weekend: the feed holds Friday's price until Monday's open, while the pool takes the chosen path. */
export function weekend({ friday, price, gapPercent, path }: DrillInput): Moment[] {
  const close = lastClose(friday)
  const open = nextOpen(close)
  const moments: Moment[] = []
  for (let now = close; now <= open; now += STEP) {
    const t = (now - close) / (open - close)
    const opened = now >= open
    const moved = path === "slow" ? t : path === "sudden" ? (opened ? 1 : 0) : Math.sin(Math.PI * t)
    const monday = path === "return" ? price : price * (1 + gapPercent / 100)
    moments.push({
      now, poolPrice: price * (1 + (gapPercent / 100) * moved), feedPrice: opened ? monday : price,
      feedUpdatedAt: opened ? now : close, effectiveAt: 0, paused: false,
    })
  }
  return moments
}

/** Steady trading: our share of each hour's fees while the price is inside the range. */
function steadyFees({ hourlyVolume, poolLiquidity, feeRate }: DrillInput): FeeModel {
  return (from, to, position): Amounts => {
    const inside = amountsAt(1, position, to.poolPrice)
    if (inside.stock === 0 || inside.usdc === 0) return { stock: 0, usdc: 0 }
    const share = position.liquidity / (position.liquidity + poolLiquidity)
    return { stock: 0, usdc: hourlyVolume * ((to.now - from.now) / 3600) * feeRate * share }
  }
}

export function runDrill(input: DrillInput) {
  const moments = weekend(input)
  const start = evenSplit(input.usd, input.price)
  const fees = steadyFees(input)
  const potoo = runPotoo(moments, input.limits, start, fees)
  const alone = runUnattended(moments, UNATTENDED_HALF, input.limits.capUsd, start, fees)
  return { moments, potoo, potooReport: buildReport(potoo)!, alone, aloneReport: buildReport(alone)! }
}
