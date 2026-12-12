"use client"

import { Changing, LiveDot } from "@/components/ui/live"
import type { Quote } from "@/lib/stocks"
import { useLiveQuotes } from "@/lib/use-live-quotes"

const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" })
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

export function gapPercent(q: Quote) {
  const gap = (q.poolUsd / q.feedUsd - 1) * 100
  return `${gap > 0 ? "+" : ""}${gap.toFixed(2)}%`
}

/** Pool price beside the feed price, and the gap between them. */
export function MarketTable({ quotes: initial }: { quotes: Quote[] | null }) {
  const quotes = useLiveQuotes(initial)
  if (!quotes) return <p className="rounded-2xl border border-border bg-card p-6 text-muted">Prices can&apos;t be read right now. Try again in a minute.</p>
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <table className="w-full text-left tabular-nums">
        <thead className="border-b border-border text-sm text-muted">
          <tr className="*:px-4 *:py-3 *:font-normal sm:*:px-6">
            <th scope="col"><LiveDot /></th>
            <th scope="col" className="text-right">Pool price</th>
            <th scope="col" className="text-right max-sm:hidden">Feed price</th>
            <th scope="col" className="text-right">Gap</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {quotes.map((q) => (
            <tr key={q.symbol} className="*:px-4 *:py-4 sm:*:px-6">
              <th scope="row" className="font-normal">
                <span className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local icon */}
                  <img src={`/stocks/${q.symbol}.png`} alt="" className="size-10 rounded-xl" />
                  <span>
                    <span className="block font-medium">{q.name}</span>
                    <span className="block text-sm text-muted">{q.symbol}</span>
                  </span>
                </span>
              </th>
              <td className="text-right font-medium"><Changing>{usd.format(q.poolUsd)}</Changing></td>
              <td className="text-right max-sm:hidden">
                <span className="block">{usd.format(q.feedUsd)}</span>
                <span className="block text-sm text-muted">{time.format(q.feedUpdatedAt * 1000)} UTC</span>
              </td>
              <td className="text-right"><Changing>{gapPercent(q)}</Changing></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
