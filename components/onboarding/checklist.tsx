"use client"

import { ArrowRight, Check } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type Step = { title: string; text: string; done: boolean; href?: string; cta?: string }

/** The first things to do, ticked off from what is really in the wallet. Goes away once they are all done. */
export function Checklist({ steps }: { steps: Step[] }) {
  const done = steps.filter((s) => s.done).length
  const next = steps.findIndex((s) => !s.done)
  if (next === -1) return null
  return (
    <section aria-labelledby="get-started" className="mt-8 rounded-[28px] bg-main p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="get-started" className="text-2xl font-semibold tracking-tight">Get started</h2>
        <div className="flex items-center gap-3 text-[15px] font-medium">
          <span className="h-2.5 w-32 overflow-hidden rounded-full bg-white/60">
            <motion.span className="block h-full rounded-full bg-ink" initial={{ width: 0 }} animate={{ width: `${(done / steps.length) * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
          </span>
          {done} of {steps.length} done
        </div>
      </div>
      <ol className={cn("mt-5 grid gap-3", steps.length === 4 ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3")}>
        {steps.map((s, i) => (
          <li key={s.title} className={cn("flex flex-col justify-between gap-5 rounded-2xl p-5 transition-colors", i === next ? "bg-white shadow-[0_0_0_3px_#111110]" : "bg-white/60")}>
            <div>
              <span className={cn("flex size-8 items-center justify-center rounded-full text-[15px] font-semibold", s.done ? "bg-ink text-white" : "bg-tile")}>
                {s.done ? <Check className="size-4" aria-label="Done" /> : i + 1}
              </span>
              <p className="mt-4 text-lg leading-tight font-semibold">{s.title}</p>
              <p className="mt-1 text-[15px]">{s.text}</p>
            </div>
            {i === next && s.href && (
              <Link href={s.href} className={buttonVariants({ className: "w-fit" })}>
                {s.cta}
                <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
