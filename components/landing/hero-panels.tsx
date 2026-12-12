"use client"

import { Check } from "lucide-react"
import { motion } from "motion/react"

import { AgentBird } from "@/components/landing/agent-bird"
import { Changing, LiveDot, useBeat } from "@/components/ui/live"
import { STOCKS } from "@/lib/stock-list"
import type { Quote } from "@/lib/stocks"
import { useLiveQuotes } from "@/lib/use-live-quotes"
import { cn } from "@/lib/utils"

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
const LIMIT = 1.5

function Says({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("relative flex min-h-[4.75rem] flex-1 items-center rounded-2xl bg-white px-4 py-3 font-display text-lg leading-snug font-semibold", className)}>
      <span className="absolute top-1/2 -left-1.5 size-4 -translate-y-1/2 rotate-45 rounded-sm bg-white" aria-hidden="true" />
      <span className="relative text-balance">{children}</span>
    </p>
  )
}

/** Potoo reads the four prices one after the other and says what it thinks of each. */
export function WatchPanel({ quotes: initial }: { quotes: Quote[] | null }) {
  const quotes = useLiveQuotes(initial)
  const at = useBeat(STOCKS.length, 2200)
  const gapOf = (q: Quote) => (q.poolUsd / q.feedUsd - 1) * 100
  const now = quotes?.find((q) => q.symbol === STOCKS[at].symbol)
  const fine = now && Math.abs(gapOf(now)) <= LIMIT
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between"><h3 className="text-3xl font-semibold">Live prices</h3><LiveDot /></div>
      <div className="mt-4 flex items-center gap-5">
        <AgentBird mood={now && !fine ? "alarm" : "watching"} look={at / 1.5 - 1} className="size-20 shrink-0 sm:size-24" />
        <Says>
          {now ? `${now.name} is ${Math.abs(gapOf(now)).toFixed(2)}% ${gapOf(now) < 0 ? "below" : "above"} its official price. ${fine ? "That's fine." : "That's too far."}` : "I can't read the prices right now."}
        </Says>
      </div>
      <ul className="mt-4 flex min-h-0 flex-1 flex-col gap-2">
        {STOCKS.map((s, i) => {
          const q = quotes?.find((x) => x.symbol === s.symbol)
          return (
            <li key={s.symbol} className={cn("flex flex-1 items-center gap-3 rounded-2xl px-4 transition-colors duration-300", i === at ? "bg-white" : "bg-white/55")}>
              {/* eslint-disable-next-line @next/next/no-img-element -- local icon */}
              <img src={`/stocks/${s.symbol}.png`} alt="" className="size-9 rounded-xl sm:size-10" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{s.name}</span>
                <span className="block text-[13px] text-muted max-sm:hidden">{q && `Official price ${usd.format(q.feedUsd)}`}</span>
              </span>
              <span className="text-lg font-medium">{q ? <Changing>{usd.format(q.poolUsd)}</Changing> : "No price"}</span>
              <span className="flex size-6 items-center justify-center rounded-full bg-main" aria-hidden="true">
                {i <= at && q && Math.abs(gapOf(q)) <= LIMIT && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><Check className="size-4" /></motion.span>}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const DRIFT = [0.2, 0.6, 1.1, 1.8, 1.8, 0.4]

/** The price drifts until it crosses the limit, and the money comes out. */
export function LimitsPanel() {
  const at = useBeat(DRIFT.length, 1500)
  const drift = DRIFT[at]
  const out = drift > LIMIT
  const back = at === DRIFT.length - 1
  return (
    <div className="flex h-full flex-col">
      <h3 className="text-3xl font-semibold">You set the limits</h3>
      <div className="mt-4 flex items-center gap-5">
        <AgentBird mood={out ? "alarm" : "watching"} look={1 - drift} className="size-20 shrink-0 sm:size-24" />
        <Says>{out ? "That's past your limit. I'm taking your money out." : back ? "The price is back. I'll return when the market opens." : "Inside your limit. Your money stays in."}</Says>
      </div>
      <div className="mt-4 flex flex-1 flex-col justify-between gap-3 rounded-2xl bg-white p-4 sm:p-5">
        <div>
          <p className="flex items-baseline justify-between text-muted">Price has drifted <span className={cn("font-display text-4xl font-semibold transition-colors sm:text-5xl", out ? "text-red" : "text-ink")}>{drift.toFixed(1)}%</span></p>
          <div className="relative mt-4 h-4 sm:mt-5 rounded-full bg-tile">
            <motion.span className={cn("absolute inset-y-0 left-0 rounded-full transition-colors", out ? "bg-red" : "bg-ink")} initial={false} animate={{ width: `${(drift / 2.2) * 100}%` }} transition={{ type: "spring", stiffness: 90, damping: 16 }} />
            <span className="absolute -inset-y-2 w-1 rounded bg-main ring-2 ring-ink" style={{ left: `${(LIMIT / 2.2) * 100}%` }} />
          </div>
          <p className="mt-3 text-right text-sm font-medium" style={{ paddingRight: `${(1 - LIMIT / 2.2) * 100 - 10}%` }}>Your limit, 1.5%</p>
        </div>
        <div className="relative grid h-12 grid-cols-2 items-center rounded-full bg-tile text-center text-[15px] font-medium">
          <motion.span className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-main" initial={false} animate={{ x: out || back ? "100%" : "0%" }} transition={{ type: "spring", stiffness: 120, damping: 17 }} />
          <span className="relative">In the pool</span>
          <span className="relative">In your vault</span>
        </div>
        <p className="text-sm text-muted">An example. Only you can change the limits.</p>
      </div>
    </div>
  )
}

const REPORT = "Potoo closed out because the pool price had slipped below the official price by more than the limit you set."
const WORDS = REPORT.split(" ")
const ASLEEP = 5 // beats before the report starts

/** Potoo watches through the night, then the report writes itself. */
export function ReportPanel() {
  const beat = useBeat(ASLEEP + WORDS.length + 16, 260)
  const written = Math.max(0, beat - ASLEEP)
  const done = written >= WORDS.length
  return (
    <div className="flex h-full flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-4">
        <h3 className="font-display text-4xl leading-[0.95] font-semibold tracking-tight text-balance sm:text-5xl">You wake up to a report</h3>
        <AgentBird mood={done ? "done" : "watching"} look={done ? 0 : 0.9} className="size-20 shrink-0 sm:size-24" />
      </div>
      <div className="flex flex-1 flex-col justify-between rounded-2xl bg-white p-5 sm:p-6">
        <p className="flex items-center justify-between text-sm text-muted">Morning report <span>{done ? "Ready" : written ? "Writing" : "Watching the price"}</span></p>
        {/* The whole text is always there, so nothing jumps while the words appear. */}
        <p className="font-display text-2xl leading-snug font-semibold">
          {WORDS.map((w, i) => <span key={i} className={cn("transition-opacity duration-300", i < written ? "opacity-100" : "opacity-0")}>{w} </span>)}
        </p>
        <p className="text-sm text-muted">Written by OpenServ in a test on real prices from 4 to 7 December.</p>
      </div>
    </div>
  )
}
