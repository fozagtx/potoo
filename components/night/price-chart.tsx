"use client"

import { useEffect, useRef, useState } from "react"

import { nyClock, usd } from "@/lib/format"
import type { LogEntry } from "@/lib/night/log"
import { priceAt } from "@/lib/night/lp"

const HEIGHT = 340
const PAD = { top: 28, right: 12, bottom: 30, left: 48 }

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/** Round price steps, about four of them. */
function priceTicks(min: number, max: number) {
  const rough = (max - min) / 4
  const base = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * base).find((s) => s >= rough)!
  const ticks = []
  for (let v = Math.ceil(min / step) * step; v <= max; v += step) ticks.push(v)
  return ticks
}

/** Pool price against feed price, the range Potoo held, and a numbered marker for every move. */
export function PriceChart({ entries, shown = entries.length, open }: { entries: LogEntry[]; shown?: number; open?: number }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState<number | null>(null)
  const first = entries[0]
  const last = entries[entries.length - 1]
  const prices = entries.flatMap((e) => [e.poolPrice, e.feedPrice])
  const spread = Math.max(Math.max(...prices) - Math.min(...prices), 1)
  const [min, max] = [Math.min(...prices) - spread * 0.2, Math.max(...prices) + spread * 0.2]

  const innerWidth = Math.max(width - PAD.left - PAD.right, 1)
  const x = (at: number) => PAD.left + ((at - first.at) / Math.max(last.at - first.at, 1)) * innerWidth
  const y = (price: number) => PAD.top + (1 - (Math.min(Math.max(price, min), max) - min) / (max - min)) * (HEIGHT - PAD.top - PAD.bottom)

  const visible = entries.slice(0, shown)
  const line = (price: (e: LogEntry) => number) => visible.map((e, i) => `${i ? "L" : "M"}${x(e.at).toFixed(1)},${y(price(e)).toFixed(1)}`).join("")
  // The feed holds each answer until the next one, so it is drawn as steps.
  const steps = visible.map((e, i) => (i ? `H${x(e.at).toFixed(1)}V${y(e.feedPrice).toFixed(1)}` : `M${x(e.at).toFixed(1)},${y(e.feedPrice).toFixed(1)}`)).join("")

  // One rectangle for each range Potoo held.
  const bands: { from: number; to: number; lo: number; hi: number; id: string }[] = []
  visible.forEach((e, i) => {
    const p = e.after.position
    if (!p) return
    const to = visible[i + 1]?.at ?? e.at
    const open = bands[bands.length - 1]
    if (open && open.id === p.id) open.to = to
    else bands.push({ from: e.at, to, lo: priceAt(p.lo), hi: priceAt(p.hi), id: p.id })
  })
  const moves = entries.filter((e) => e.action !== "hold")
  const point = hover === null ? null : visible[Math.min(hover, visible.length - 1)]
  // Markers that would touch go on separate rows: each takes the first row with space.
  const rowEnds: number[] = []
  const rows = moves.map((m) => {
    const free = rowEnds.findIndex((end) => x(m.at) - end >= 22)
    const row = free === -1 ? rowEnds.length : free
    rowEnds[row] = x(m.at)
    return row
  })
  // Whole hours from the close, so the labels read 4 PM and not 5:09 AM.
  const hours = (last.at - first.at) / 3600
  const every = [0.25, 0.5, 1, 2, 4, 6, 12, 24].find((h) => hours / h <= (width > 700 ? 7 : 3)) ?? 48
  const times = Array.from({ length: Math.floor(hours / every) + 1 }, (_, i) => first.at + i * every * 3600)

  return (
    <figure className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <figcaption className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-ink" aria-hidden="true" />Pool price</span>
        <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-chart-1" aria-hidden="true" />Feed price</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded-sm bg-main/40" aria-hidden="true" />Potoo&apos;s range</span>
      </figcaption>
      <div ref={ref} className="relative">
        <svg
          width={width} height={HEIGHT} role="img"
          aria-label={`Pool and feed price from ${nyClock(first.at)} to ${nyClock(last.at)} New York time, with ${moves.length} moves. The same moves are listed below.`}
          onPointerMove={(e) => {
            const at = first.at + ((e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left) / innerWidth) * (last.at - first.at)
            const index = visible.findIndex((v) => v.at >= at)
            setHover(index === -1 ? visible.length - 1 : index)
          }}
          onPointerLeave={() => setHover(null)}
          className="block touch-pan-y"
        >
          {width > 0 && (
            <>
              {priceTicks(min, max).map((v) => (
                <g key={v}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} className="stroke-border" />
                  <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" className="fill-muted text-xs tabular-nums">${v.toFixed(0)}</text>
                </g>
              ))}
              {times.map((at) => (
                <text key={at} x={Math.min(x(at), width - 62)} y={HEIGHT - 8} className="fill-muted text-xs">{nyClock(at)}</text>
              ))}
              {bands.map((b) => (
                <rect key={b.id + b.from} x={x(b.from)} width={Math.max(x(b.to) - x(b.from), 1)} y={y(b.hi)} height={Math.max(y(b.lo) - y(b.hi), 0)} className="fill-main/25" />
              ))}
              {open !== undefined && open > first.at && open < last.at && (
                <g>
                  <line x1={x(open)} x2={x(open)} y1={PAD.top} y2={HEIGHT - PAD.bottom} strokeDasharray="3 4" className="stroke-muted" />
                  <text x={x(open) - 6} y={HEIGHT - PAD.bottom - 8} textAnchor="end" className="fill-muted text-xs">Market opens</text>
                </g>
              )}
              <path d={steps} fill="none" strokeWidth={2} className="stroke-chart-1" />
              <path d={line((e) => e.poolPrice)} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-ink" />
              {moves.map((m, i) => {
                if (m.at > visible[visible.length - 1].at) return null
                const top = rows[i] * 22 + 12
                return (
                  <g key={m.at} transform={`translate(${x(m.at)},${top})`}>
                    <line y1={10} y2={Math.max(y(m.poolPrice) - top, 10)} className="stroke-ink/25" />
                    <circle r={10} className={m.action === "close" ? "fill-ink stroke-card" : "fill-main stroke-card"} strokeWidth={2} />
                    <text textAnchor="middle" y={4} className={m.action === "close" ? "fill-white text-xs font-medium" : "fill-ink text-xs font-medium"}>{i + 1}</text>
                  </g>
                )
              })}
              {point && (
                <g>
                  <line x1={x(point.at)} x2={x(point.at)} y1={PAD.top} y2={HEIGHT - PAD.bottom} className="stroke-ink/40" />
                  <circle cx={x(point.at)} cy={y(point.feedPrice)} r={4} strokeWidth={2} className="fill-chart-1 stroke-card" />
                  <circle cx={x(point.at)} cy={y(point.poolPrice)} r={4} strokeWidth={2} className="fill-ink stroke-card" />
                </g>
              )}
            </>
          )}
        </svg>
        {point && (
          <div
            className="pointer-events-none absolute top-8 w-44 rounded-xl border border-border bg-card p-3 text-sm"
            style={{ left: Math.min(Math.max(x(point.at) + (x(point.at) > width / 2 ? -188 : 12), 0), Math.max(width - 176, 0)) }}
          >
            <p className="text-muted">{nyClock(point.at)}</p>
            <p className="mt-1 flex justify-between"><span>Pool</span><span className="font-medium tabular-nums">{usd(point.poolPrice)}</span></p>
            <p className="flex justify-between"><span>Feed</span><span className="font-medium tabular-nums">{usd(point.feedPrice)}</span></p>
          </div>
        )}
      </div>
    </figure>
  )
}
