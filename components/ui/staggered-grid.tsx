"use client"

// Adapted from VengeanceUI's staggered-grid (MIT, github.com/Ashutoshx7/VengeanceUI).
import { motion, useScroll, useTransform, type MotionValue } from "motion/react"
import { useRef, useState } from "react"

import { cn } from "@/lib/utils"

export type Panel = { title: string; icon: React.ReactNode; content: React.ReactNode }

/** Tiles rise column by column as the page scrolls, around three panels that open one at a time. */
export function StaggeredGrid({ tiles, panels }: { tiles: React.ReactNode[][]; panels: Panel[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] })
  const [left2, left1, right1, right2] = tiles
  return (
    <div ref={ref} className="grid gap-4 overflow-clip lg:h-[560px] lg:grid-cols-[1fr_1fr_5.2fr_1fr_1fr]">
      <Column tiles={left2} progress={scrollYProgress} distance={2} />
      <Column tiles={left1} progress={scrollYProgress} distance={1} />
      <Panels panels={panels} />
      <Column tiles={right1} progress={scrollYProgress} distance={1} />
      <Column tiles={right2} progress={scrollYProgress} distance={2} />
    </div>
  )
}

function Column({ tiles, progress, distance }: { tiles: React.ReactNode[]; progress: MotionValue<number>; distance: number }) {
  const start = 0.2 + distance * 0.12
  const y = useTransform(progress, [start, start + 0.45], [160 * distance, 0])
  const opacity = useTransform(progress, [start, start + 0.3], [0, 1])
  return (
    <motion.div aria-hidden="true" style={{ y, opacity }} className="hidden motion-reduce:transform-none! motion-reduce:opacity-100! grid-rows-3 gap-4 lg:grid">
      {tiles.map((tile, i) => (
        <div key={i} className="flex items-center justify-center rounded-[28px] border border-border bg-white transition-colors duration-300 hover:bg-main">
          {tile}
        </div>
      ))}
    </motion.div>
  )
}

function Panels({ panels }: { panels: Panel[] }) {
  const [active, setActive] = useState(0)
  return (
    <div className="flex h-[640px] flex-col gap-3 lg:h-full lg:flex-row">
      {panels.map((panel, i) => {
        const open = i === active
        return (
          <section
            key={panel.title}
            aria-label={panel.title}
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            className={cn(
              "relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-[28px] transition-[flex-grow,background-color] duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] motion-reduce:transition-none",
              open ? "grow-[6] bg-main" : "grow border border-border bg-white",
            )}
          >
            <div inert={!open} className={cn("absolute inset-0 p-5 transition-opacity sm:p-7", open ? "opacity-100 delay-150 duration-300" : "opacity-0 duration-100")}>
              {panel.content}
            </div>
            <button
              type="button"
              aria-expanded={open}
              tabIndex={open ? -1 : 0}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              className={cn("absolute inset-0 flex items-center gap-4 px-5 transition-opacity duration-300 outline-none lg:flex-col lg:justify-center lg:gap-3 lg:px-0", open && "pointer-events-none opacity-0")}
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-main [&>svg]:size-6">{panel.icon}</span>
              <span className="px-2 text-center text-[15px] leading-tight font-medium">{panel.title}</span>
            </button>
          </section>
        )
      })}
    </div>
  )
}

export type Row = { image?: string; label: string; text?: string; value: string }

/** A titled list for the inside of a panel. */
export function PanelList({ title, rows, note }: { title: string; rows: Row[]; note?: string }) {
  return (
    <div className="flex h-full flex-col">
      <h3 className="text-3xl font-semibold">{title}</h3>
      <ul className="mt-5 flex min-h-0 flex-1 flex-col divide-y divide-border rounded-2xl bg-white px-5">
        {rows.map((r) => (
          <li key={r.label} className="flex flex-1 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- local icon */}
            {r.image && <img src={r.image} alt="" className="size-10 rounded-xl" />}
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{r.label}</span>
              {r.text && <span className="block text-sm text-muted">{r.text}</span>}
            </span>
            <span className="shrink-0 text-lg font-medium tabular-nums">{r.value}</span>
          </li>
        ))}
      </ul>
      {note && <p className="mt-4 text-sm">{note}</p>}
    </div>
  )
}

export function PanelText({ title, children, note }: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <h3 className="font-display text-5xl leading-[0.95] font-semibold tracking-tight text-balance sm:text-6xl">{title}</h3>
      <div>
        <div className="max-w-sm text-xl leading-snug">{children}</div>
        {note && <p className="mt-4 text-sm">{note}</p>}
      </div>
    </div>
  )
}
