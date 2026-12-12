"use client"

import { motion } from "motion/react"

const COINS = [{ x: -58, delay: 0 }, { x: 34, delay: 0.45 }, { x: -14, delay: 0.9 }, { x: 62, delay: 1.35 }, { x: -36, delay: 1.8 }]

/** Dollars dropping in from above, onto whatever sits underneath. */
export function Coins({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex size-56 items-end justify-center">
      {COINS.map((c) => (
        <motion.span
          key={c.x}
          className="absolute top-0 left-1/2 -ml-6 flex size-12 items-center justify-center rounded-full border-[3px] border-ink bg-white font-display text-2xl font-semibold motion-reduce:hidden"
          initial={{ opacity: 0, x: c.x, y: -60 }}
          animate={{ opacity: [0, 1, 1, 0], y: [-60, -10, 70, 110], x: [c.x, c.x, c.x * 0.5, 0], rotate: [0, 90, 200, 260] }}
          transition={{ duration: 2.25, delay: c.delay, repeat: Infinity, ease: "easeIn" }}
        >
          $
        </motion.span>
      ))}
      <div className="relative">{children}</div>
    </div>
  )
}
