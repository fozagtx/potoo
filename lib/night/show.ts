import weekend from "@/data/night-2026-12-07.json"
import type { Frame } from "@/components/landing/agent-show"

import type { LogEntry } from "./log"
import { momentsOf, recordedFees, type Recording } from "./recorded"
import { evenSplit, runPotoo } from "./simulate"

const LIMITS = { capUsd: 1000, maxWidth: 800, maxDriftBps: 150 }

function sayFor(entry: LogEntry, first: boolean) {
  if (entry.action === "close") return "The price fell past your limit. I'm taking your money out."
  if (entry.action === "move") return "The price moved a little. I'm moving your money to match."
  return first ? "The market just closed. I'm putting your $1,000 to work." : "The market is open again. I'm putting your money back in."
}

/** The recorded weekend for the landing page. Every move is kept; the quiet hours in between are thinned out. */
export function weekendShow() {
  const recording = weekend as Recording
  const moments = momentsOf(recording)
  const entries = runPotoo(moments, LIMITS, evenSplit(LIMITS.capUsd, moments[0].poolPrice), recordedFees(recording))
  const frames: Frame[] = entries.flatMap((e, n) => {
    const moved = e.action !== "hold"
    const keep = moved || n === entries.length - 1 || (n < 40 ? n % 2 === 0 : n % 12 === 0)
    return keep ? [{ at: e.at, pool: e.poolPrice, official: e.feedPrice, inPool: !!e.after.position, check: n + 1, ...(moved && { say: sayFor(e, n === 0) }) }] : []
  })
  return { frames, limit: LIMITS.maxDriftBps / 10_000, moves: entries.filter((e) => e.action !== "hold").length }
}
