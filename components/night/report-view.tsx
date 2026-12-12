import { explorer } from "@/lib/contracts"
import { nyClock, usd, usdChange } from "@/lib/format"
import type { ReportText } from "@/lib/db/schema"
import type { LogEntry, Report } from "@/lib/night/log"
import { priceAt } from "@/lib/night/lp"
import { summaryFor, wordsFor } from "@/lib/night/words"

const ACTIONS = { hold: "Waited", open: "Opened a range", move: "Moved the range", close: "Pulled out" } as const

/** Fees beside losses, always together. */
export function ReportTotals({ report }: { report: Report }) {
  const items = [
    { label: "Fees earned", value: usdChange(report.feesUsd), note: "From trades inside the range" },
    { label: "Price moves", value: usdChange(report.priceUsd), note: "Against holding the same tokens" },
    { label: "Overall", value: usdChange(report.netUsd), note: `Worth ${usd(report.endValue)}. Holding: ${usd(report.holdValue)}` },
  ]
  return (
    <dl className="grid overflow-hidden rounded-2xl border border-border bg-card max-sm:divide-y sm:grid-cols-3 sm:divide-x divide-border">
      {items.map((item) => (
        <div key={item.label} className="p-5">
          <dt className="text-sm text-muted">{item.label}</dt>
          <dd>
            <span className="mt-1 block font-display text-3xl font-semibold tracking-tight tabular-nums">{item.value}</span>
            <span className="mt-1 block text-sm text-muted">{item.note}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Every move, its reason and its transactions. Numbers come from the log; only the sentence may be written by a model. */
export function MoveList({ moves, text }: { moves: LogEntry[]; text?: ReportText | null }) {
  if (moves.length === 0) return <p className="rounded-2xl border border-border bg-card p-5 text-muted">No moves yet.</p>
  return (
    <ol className="divide-y divide-border rounded-2xl border border-border bg-card">
      {moves.map((m, i) => (
        <li key={m.at} className="grid gap-x-6 gap-y-1 p-5 sm:grid-cols-[170px_1fr]">
          <div>
            <p className="font-medium">{i + 1}. {m.status === "failed" ? "Move failed" : ACTIONS[m.action]}</p>
            <p className="text-sm text-muted">{nyClock(m.at)}</p>
          </div>
          <div className="text-[15px]">
            <p>{text?.moves.find((t) => t.at === m.at)?.text ?? wordsFor(m)}</p>
            <p className="mt-1 text-muted">
              {m.reason} Pool {usd(m.poolPrice)}, feed {usd(m.feedPrice)}.
              {m.range && m.action !== "close" && ` Range ${usd(priceAt(m.range.lo))} to ${usd(priceAt(m.range.hi))}.`}
            </p>
            {m.error && <p className="mt-1 text-red">{m.error}</p>}
            {m.txs.map((tx) => (
              <a key={tx.hash} href={`${explorer}/tx/${tx.hash}`} target="_blank" rel="noreferrer" className="mt-1 mr-4 inline-flex min-h-8 items-center font-medium underline decoration-outline underline-offset-4 hover:decoration-ink">
                See transaction: {tx.what}
              </a>
            ))}
          </div>
        </li>
      ))}
    </ol>
  )
}

export const ReportSummary = ({ report, text }: { report: Report; text?: ReportText | null }) => (
  <p className="max-w-2xl text-[17px]">{text?.summary ?? summaryFor(report)}</p>
)
