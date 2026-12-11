"use client"

import type { LucideIcon } from "lucide-react"
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react"

import { cn } from "@/lib/utils"

export type StickerDef = { x: number; y: number; depth: number; rotate: number; desktopOnly?: boolean; node: React.ReactNode }

export function StockSticker({ symbol, size = "size-24" }: { symbol: string; size?: string }) {
  return (
    <div className={cn("sticker overflow-hidden rounded-[28px] border-[5px] border-white bg-white", size)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local icon */}
      <img src={`/stocks/${symbol}.png`} alt={symbol} draggable={false} className="size-full object-cover select-none" />
    </div>
  )
}

export function IconSticker({ icon: Icon, fill = "bg-ink", size = "size-20" }: { icon: LucideIcon; fill?: string; size?: string }) {
  return (
    <div className={cn("sticker flex items-center justify-center rounded-[28px] border-[5px] border-white", fill, size)}>
      <Icon className="size-1/2 text-main" strokeWidth={2} aria-hidden="true" />
    </div>
  )
}

export function TextSticker({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("sticker rounded-full border-[5px] border-white px-5 py-2 text-center text-xl leading-none font-black whitespace-nowrap", className)}>
      {children}
    </div>
  )
}

const spring = { type: "spring", stiffness: 140, damping: 16, mass: 0.9 } as const

function Sticker({ def, i, mx, my, reduce }: { def: StickerDef; i: number; mx: MotionValue<number>; my: MotionValue<number>; reduce: boolean }) {
  const x = useTransform(mx, (v) => v * def.depth)
  const y = useTransform(my, (v) => v * def.depth)
  return (
    <div
      className={cn("absolute z-10 max-md:hidden", def.desktopOnly && "hidden lg:block")}
      style={{ left: `${def.x}%`, top: `${def.y}%`, transform: "translate(-50%, -50%)" }}
    >
      <motion.div initial={{ opacity: 0, scale: 0.1 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...spring, delay: 0.4 + i * 0.05 }}>
        <motion.div style={{ x, y }}>
          <motion.div animate={reduce ? undefined : { y: [0, -9, 0] }} transition={{ duration: 3.4 + (i % 4) * 0.3, repeat: Infinity, ease: "easeInOut" }}>
            <motion.div
              style={{ rotate: def.rotate }}
              drag
              dragSnapToOrigin
              dragElastic={0.5}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              className="cursor-grab active:cursor-grabbing"
            >
              {def.node}
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  )
}

/** Headline on the dotted page, then a yellow stage holding the live product with draggable stickers around it. */
export function HeroFrame({ title, lede, stickers, stage, children }: { title: [string, string]; lede: string; stickers: StickerDef[]; stage: React.ReactNode; children: React.ReactNode }) {
  const reduce = useReducedMotion() ?? false
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const mx = useSpring(rawX, { stiffness: 60, damping: 18 })
  const my = useSpring(rawY, { stiffness: 60, damping: 18 })
  return (
    <section className="px-4 pt-14 sm:px-16 sm:pt-16">
      <div className="flex flex-col items-center text-center">
        <h1 className="text-[clamp(3rem,11.5vw,10.5rem)] leading-[0.9] font-semibold tracking-[-0.035em]">
          <span className="block">{title[0]}</span> <span className="block">{title[1]}</span>
        </h1>
        <p className="mt-8 max-w-2xl text-xl leading-normal text-muted sm:text-2xl">{lede}</p>
        <div className="mt-8">{children}</div>
      </div>
      <div
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== "mouse") return
          const r = e.currentTarget.getBoundingClientRect()
          rawX.set((e.clientX - r.left) / r.width - 0.5)
          rawY.set((e.clientY - r.top) / r.height - 0.5)
        }}
        className="relative mx-auto mt-14 max-w-[1312px] overflow-hidden rounded-[28px] bg-main px-3 py-10 sm:px-10 sm:py-20"
      >
        {stickers.map((def, i) => (
          <Sticker key={i} def={def} i={i} mx={mx} my={my} reduce={reduce} />
        ))}
        <div className="relative mx-auto max-w-[620px]">{stage}</div>
      </div>
    </section>
  )
}

export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
