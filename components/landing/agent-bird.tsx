"use client"

import { motion } from "motion/react"

export type Mood = "watching" | "alarm" | "done"

/** Potoo itself. Its eyes follow the price (look runs from -1, up, to 1, down) and open wide when it has to act. */
export function AgentBird({ mood, look, className }: { mood: Mood; look: number; className?: string }) {
  const pupil = mood === "alarm" ? 12.5 : 8.5
  return (
    <motion.svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      animate={mood === "alarm" ? { rotate: [0, -5, 5, -4, 3, 0], y: [0, -6, 0] } : { rotate: 0, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <path d="M50 8C22 8 8 28 8 56c0 24 18 38 42 38s42-14 42-38C92 28 78 8 50 8z" fill="#111110" />
      {[30, 70].map((x) => (
        <g key={x} clipPath={`url(#potoo-eye-${x})`}>
          <clipPath id={`potoo-eye-${x}`}><circle cx={x} cy="46" r="18.3" /></clipPath>
          <circle cx={x} cy="46" r="18" fill="#fff" />
          <motion.circle cx={x} cy="46" r="8.5" fill="#111110" animate={{ r: pupil, x: mood === "done" ? 0 : 5, y: mood === "done" ? 0 : look * 6 }} transition={{ type: "spring", stiffness: 180, damping: 18 }} />
          <motion.circle cx={x + 3} cy="42" r="2.5" fill="#fff" animate={{ x: mood === "done" ? 0 : 5, y: mood === "done" ? 0 : look * 6 }} transition={{ type: "spring", stiffness: 180, damping: 18 }} />
          {/* Eyelid: drops halfway once the night is over, blinks the rest of the time. */}
          <motion.rect
            x={x - 19} y="27" width="38" height="38" fill="#111110"
            style={{ originY: 0 }}
            initial={{ scaleY: 0 }}
            animate={mood === "done" ? { scaleY: 0.5 } : mood === "alarm" ? { scaleY: 0 } : { scaleY: [0, 0, 1, 0] }}
            transition={mood === "watching" ? { duration: 3.2, times: [0, 0.92, 0.96, 1], repeat: Infinity } : { duration: 0.3 }}
          />
        </g>
      ))}
      <path d="M42 66h16l-8 10z" fill="#FFC81E" />
    </motion.svg>
  )
}
