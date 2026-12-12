"use client"

import { FileText, Pause, Play, Ruler, Search, Wallet } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"

import { AgentBird, type Mood } from "@/components/landing/agent-bird"
import { Button } from "@/components/ui/button"
import { nyClock, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

/** One check by the agent. `say` is set only when it moved the money. */
export type Frame = { at: number; pool: number; official: number; inPool: boolean; check: number; say?: string }

const STEPS = [
  { icon: Search, label: "Checks the price" },
  { icon: Ruler, label: "Compares it with your limit" },
  { icon: Wallet, label: "Moves your money if it has to" },
  { icon: FileText, label: "Writes your report" },
]
const STEP_MS = 120
const MOVE_MS = 3000
const END_MS = 5000

/** Plays the recorded weekend: the bird watches the price, and the money moves when the rules say so. */
export function AgentShow({ frames, limit, moves }: { frames: Frame[]; limit: number; moves: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const last = frames.length - 1
  const now = frames[i]
  const ended = i === last

  // Plays only while it is on screen. People who ask for less motion get the finished picture and can press play.
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const observer = new IntersectionObserver(([entry]) => {
      if (!still) return setPlaying(entry.isIntersecting)
      if (entry.isIntersecting) {
        setI(last)
        observer.disconnect()
      }
    }, { threshold: 0.35 })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [last])

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => setI(ended ? 0 : i + 1), ended ? END_MS : now.say ? MOVE_MS : STEP_MS)
    return () => clearTimeout(timer)
  }, [playing, i, ended, now.say])

  const prices = frames.flatMap((f) => [f.pool, f.official * (1 - limit)])
  const [min, max] = [Math.min(...prices) - 1, Math.max(...prices) + 1]
  const x = (n: number) => (n / last) * 100
  const y = (price: number) => (1 - (price - min) / (max - min)) * 100
  const seen = frames.slice(0, i + 1)
  const path = (value: (f: Frame) => number) => seen.map((f, n) => `${n ? "L" : "M"}${x(n).toFixed(2)},${y(value(f)).toFixed(2)}`).join("")
  const outFrom = frames.findIndex((f) => !f.inPool)
  const outTo = frames.findIndex((f, n) => n > outFrom && f.inPool)

  const mood: Mood = ended ? "done" : now.say && !now.inPool ? "alarm" : "watching"
  const step = ended ? 3 : now.say ? 2 : Math.floor(i / 4) % 2
  const words = ended
    ? "All done. Your report is ready."
    : now.say ?? (now.inPool ? "The price is inside your limit. I'll check again in 5 minutes." : "Your money is out. I'm still checking every 5 minutes.")

  return (
    <div ref={ref} className="grid overflow-hidden rounded-[28px] border border-border bg-white lg:grid-cols-[400px_1fr]">
      <div className="flex flex-col items-center justify-between gap-6 bg-main p-6 sm:p-8">
        <div className="relative w-full rounded-3xl bg-white p-5">
          <p className="flex min-h-[5.25rem] items-center font-display text-xl leading-snug font-semibold text-balance" aria-hidden="true">{words}</p>
          <span className="absolute -bottom-2 left-1/2 size-5 -translate-x-1/2 rotate-45 rounded-sm bg-white" />
        </div>
        <AgentBird mood={mood} look={(y(now.pool) - 50) / 50} className="w-44 sm:w-52" />
        <div className="w-full">
          <div className="relative grid h-14 grid-cols-2 items-center rounded-full bg-white/60 text-center text-[15px] font-medium">
            <motion.span
              className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-ink"
              initial={false}
              animate={{ x: now.inPool ? "0%" : "100%" }}
              transition={{ type: "spring", stiffness: 120, damping: 17 }}
            />
            <span className={cn("relative transition-colors", now.inPool && "text-white")}>In the pool</span>
            <span className={cn("relative transition-colors", !now.inPool && "text-white")}>In your vault</span>
          </div>
          <p className="mt-3 text-center text-sm">Where your $1,000 is right now</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-6 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-muted">{nyClock(now.at)} in New York</p>
            <p className="mt-1 font-display text-5xl font-semibold tracking-tight tabular-nums">{usd(now.pool)}</p>
            <p className="mt-1 text-sm text-muted tabular-nums">Alphabet. Check {now.check} of {frames[last].check}</p>
          </div>
          <Button variant="neutral" size="icon" className="shrink-0" aria-label={playing ? "Pause the animation" : "Play the animation"} onClick={() => { if (!playing && ended) setI(0); setPlaying(!playing) }}>
            {playing ? <Pause /> : <Play />}
          </Button>
        </div>

        <div className="relative h-52 sm:h-60" aria-hidden="true">
          {i >= outFrom && (
            <div className="absolute inset-y-0 rounded-xl bg-tile" style={{ left: `${x(outFrom)}%`, width: `${x(Math.min(i, outTo)) - x(outFrom)}%` }}>
              {i > outFrom + 25 && <span className="absolute top-3 left-4 text-sm text-muted">Money out of the pool</span>}
            </div>
          )}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <path d={path((f) => f.official * (1 - limit))} fill="none" stroke="#B3261E" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
            <path d={path((f) => f.pool)} fill="none" stroke="#111110" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {seen.map((f, n) => f.say && (
            <motion.span key={n} initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -mt-2.5 -ml-2.5 size-5 rounded-full border-[3px] border-white bg-ink" style={{ left: `${x(n)}%`, top: `${y(f.pool)}%` }} />
          ))}
          <span className="absolute -mt-3 -ml-3 size-6 rounded-full border-4 border-white bg-main shadow-[0_0_0_2px_#111110]" style={{ left: `${x(i)}%`, top: `${y(now.pool)}%` }} />
        </div>
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          <span className="flex items-center gap-2"><span className="h-[3px] w-5 rounded bg-ink" />Price in the pool</span>
          <span className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-red" />Your limit, {(limit * 100).toFixed(1)}% below the official price</span>
        </p>

        <ol className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {STEPS.map(({ icon: Icon, label }, n) => (
            <li key={label} className="relative flex items-center gap-3 rounded-2xl border border-border p-3 text-[15px] leading-tight font-medium">
              <AnimatePresence>
                {step === n && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute -inset-px rounded-2xl bg-main" />}
              </AnimatePresence>
              <Icon className="relative size-5 shrink-0" aria-hidden="true" />
              <span className="relative">{label}</span>
            </li>
          ))}
        </ol>
        <p className="text-sm text-muted">
          Real Alphabet prices from 4 to 7 December, run through Potoo&apos;s rules: {frames[last].check} checks, {moves} moves. This is a replay, not a trade Potoo made.
        </p>
      </div>
      <ol className="sr-only">
        {frames.filter((f) => f.say).map((f) => <li key={f.at}>{nyClock(f.at)}, {usd(f.pool)}: {f.say}</li>)}
      </ol>
    </div>
  )
}
