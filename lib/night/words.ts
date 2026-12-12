import type { ReportText } from "../db/schema"
import type { LogEntry, Report } from "./log"

/** Plain words for one move, used when no model is available or its text fails the checks. */
export function wordsFor(entry: LogEntry): string {
  if (entry.status === "failed") return "Potoo tried to make this move, but the transaction did not go through. It tried again at the next check."
  const placed = entry.action === "open" ? "put your tokens to work" : "moved your range"
  switch (entry.state) {
    case "change":
      return "The stock token had a change coming or was paused. Potoo took everything out of the pool, because prices can jump when that happens."
    case "drift":
      return "The pool price moved too far from the feed price. Potoo took everything out and held the tokens, so you would not keep trading at a price it could not trust."
    case "preopen":
      return `The market was about to open. Potoo ${placed} around the latest pool price, to be ready for the morning.`
    case "open":
      return `The market was open and the feed was moving. Potoo ${placed} in a tight band around the feed price, where more trades pay you fees.`
    case "closed":
      return entry.action === "close"
        ? "The old range no longer fitted and no new one could be placed, so Potoo held the tokens."
        : `The market was closed. Potoo ${placed} in a wider band, because prices can wander further before anyone can check them against the stock market.`
  }
}

export function summaryFor(report: Report): string {
  const pulled = report.moves.some((m) => m.state === "drift" && m.action === "close")
  if (report.moves.length === 0) return "A quiet night. Potoo checked the prices and nothing needed to move."
  return pulled
    ? "The pool price ran away from the feed price during the night, so Potoo pulled out and waited for the open."
    : "The pool stayed close enough to the feed, so Potoo stayed in and adjusted the range as the night went on."
}

export const templateText = (report: Report): ReportText => ({
  summary: summaryFor(report),
  moves: report.moves.map((m) => ({ at: m.at, text: wordsFor(m) })),
  writtenBy: "template",
})
