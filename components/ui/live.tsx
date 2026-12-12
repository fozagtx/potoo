"use client"

import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"

/** A number that lights up for a moment when it changes. */
export function Changing({ children }: { children: string }) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span key={children} initial={{ backgroundColor: "#FFC81E" }} animate={{ backgroundColor: "rgba(255,200,30,0)" }} transition={{ duration: 1.6 }} className="inline-block rounded-md px-1 tabular-nums">
        {children}
      </motion.span>
    </AnimatePresence>
  )
}

export function LiveDot() {
  return (
    <span className="flex items-center gap-2 text-sm font-medium">
      <span className="relative flex size-2.5">
        <span className="absolute inset-0 animate-ping rounded-full bg-green motion-reduce:hidden" />
        <span className="relative size-2.5 rounded-full bg-green" />
      </span>
      Live
    </span>
  )
}

/** Counts 0, 1, 2 and round again. Stays on the last one for people who ask for less motion. */
export function useBeat(count: number, ms: number) {
  const [beat, setBeat] = useState(0)
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const timer = still ? setTimeout(() => setBeat(count - 1), 0) : setInterval(() => setBeat((b) => (b + 1) % count), ms)
    return () => { clearTimeout(timer); clearInterval(timer) }
  }, [count, ms])
  return beat
}
