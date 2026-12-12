"use client"

// Adapted from VengeanceUI's shared-tooltip-avatars (MIT, github.com/Ashutoshx7/VengeanceUI).
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"

export type Avatar = { name: string; image: string }

/** Overlapping logos that share one tooltip, which slides between them. */
export function SharedTooltipAvatars({ items }: { items: Avatar[] }) {
  const [tip, setTip] = useState<{ name: string; left: number } | null>(null)
  const show = (name: string, el: HTMLElement) => setTip({ name, left: el.offsetLeft + el.offsetWidth / 2 })
  return (
    <ul onPointerLeave={() => setTip(null)} className="relative flex w-fit">
      <AnimatePresence>
        {tip && (
          <motion.li
            aria-hidden="true"
            initial={{ opacity: 0, x: "-50%", y: 6, left: tip.left }}
            animate={{ opacity: 1, x: "-50%", y: 0, left: tip.left }}
            exit={{ opacity: 0, x: "-50%", y: 6 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="pointer-events-none absolute -top-11 z-20 rounded-full border border-border bg-white px-3.5 py-1.5 text-sm font-medium whitespace-nowrap"
          >
            {tip.name}
          </motion.li>
        )}
      </AnimatePresence>
      {items.map((item) => (
        <li key={item.name} onPointerEnter={(e) => show(item.name, e.currentTarget)} className="relative -ml-3 transition-transform duration-300 ease-out first-of-type:ml-0 hover:z-10 hover:-translate-y-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element -- local icon */}
          <img src={item.image} alt={item.name} className="size-14 rounded-full border-[3px] border-white bg-white object-cover shadow-sm" />
        </li>
      ))}
    </ul>
  )
}
