"use client"

import { Check, LoaderCircle } from "lucide-react"
import { motion } from "motion/react"

import { WelcomeArt } from "@/components/onboarding/app-art"
import { cn } from "@/lib/utils"

/** The loading page's looks. `done` is how many of the steps are finished. */
export function WelcomeView({ steps, done, children }: { steps: string[]; done: number; children?: React.ReactNode }) {
  const finished = done >= steps.length
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center p-4">
      <div className="w-full max-w-[520px] overflow-hidden rounded-[28px] border border-border bg-white">
        <div className="flex h-64 items-center justify-center overflow-hidden bg-main">
          <WelcomeArt finished={finished} />
        </div>
        <div className="p-6 sm:p-8">
          <h1 className="text-4xl font-semibold text-balance">{finished ? "You're in" : "Getting your account ready"}</h1>
          <div role="progressbar" aria-label="Getting your account ready" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} className="mt-6 h-3 overflow-hidden rounded-full bg-tile">
            {/* Creeps into the step it is working on, so it never looks stuck. */}
            <motion.div className="h-full rounded-full bg-ink" initial={{ width: "4%" }} animate={{ width: `${finished ? 100 : ((done + 0.7) / steps.length) * 100}%` }} transition={{ duration: finished ? 0.4 : 2.5, ease: "easeOut" }} />
          </div>
          <ul className="mt-6 flex flex-col gap-4">
            {steps.map((label, i) => (
              <li key={label} className={cn("flex items-center gap-3 text-[17px] transition-colors", i > done ? "text-muted" : "font-medium")}>
                <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", i < done ? "bg-main" : "bg-tile")}>
                  {i < done ? (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 16 }}><Check className="size-4" aria-label="Done" /></motion.span>
                  ) : i === done && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                </span>
                <span className="min-w-0 break-words">{label}</span>
              </li>
            ))}
          </ul>
          {children}
        </div>
      </div>
    </main>
  )
}
