"use client"

import { CircleHelp } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useRouter } from "next/navigation"
import { useState, useSyncExternalStore } from "react"
import { useAccount } from "wagmi"

import { APP_NAME } from "@/components/app-shell/nav-items"
import { LAST_STEP, slides } from "@/components/onboarding/slides"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

const KEY = `${APP_NAME.toLowerCase()}:tour-seen`
const listeners = new Set<() => void>()
let asked = false // opened by hand from the menu
let seenInMemory = false // still works when storage is blocked

function seen() {
  try {
    return seenInMemory || localStorage.getItem(KEY) === "yes"
  } catch {
    return seenInMemory
  }
}
function change(open: boolean) {
  asked = open
  if (!open) {
    seenInMemory = true
    try {
      localStorage.setItem(KEY, "yes")
    } catch {}
  }
  listeners.forEach((notify) => notify())
}
const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

/** Opens by itself the first time someone is signed in, and from "How it works" after that. */
export function Tour() {
  const { isConnected } = useAccount()
  const state = useSyncExternalStore(subscribe, () => (asked ? "asked" : seen() ? "seen" : "new"), () => "seen")
  const open = state === "asked" || (state === "new" && isConnected)
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-[28px] p-0 sm:max-w-[920px]">
        <Slides />
      </DialogContent>
    </Dialog>
  )
}

function Slides() {
  const router = useRouter()
  const [i, setI] = useState(0)
  const slide = slides[i]
  const last = i === slides.length - 1
  return (
    <div className="grid md:min-h-[480px] md:grid-cols-2">
      <div className="relative flex h-60 items-center justify-center overflow-hidden bg-main sm:h-72 md:h-auto" aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.22 }} className="size-full p-6">
            <div className="flex size-full items-center justify-center max-sm:scale-[0.78]">{slide.art}</div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex flex-col justify-between gap-8 p-6 sm:p-9">
        <div>
          <p className="text-sm text-muted">{i + 1} of {slides.length}</p>
          <DialogTitle className="mt-3 text-4xl leading-[1.05] font-semibold text-balance">{slide.title}</DialogTitle>
          <DialogDescription className="mt-4 min-h-[5.5rem] text-[17px] leading-relaxed text-muted">{slide.body}</DialogDescription>
        </div>
        <div>
          <div className="mb-6 flex gap-1.5" aria-hidden="true">
            {slides.map((s, n) => <span key={s.title} className={cn("h-2 rounded-full transition-all duration-300", n === i ? "w-8 bg-ink" : "w-2 bg-outline")} />)}
          </div>
          <div className="flex items-center justify-between gap-3">
            <Button variant="neutral" onClick={() => (i ? setI(i - 1) : change(false))}>{i ? "Back" : "Skip"}</Button>
            <Button
              onClick={() => {
                if (!last) return setI(i + 1)
                change(false)
                router.push(LAST_STEP.href)
              }}
            >
              {last ? LAST_STEP.label : "Next"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function TourButton({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <button type="button" onClick={() => change(true)} className={className} aria-label={compact ? "How it works" : undefined}>
      <CircleHelp className="size-5 shrink-0" aria-hidden="true" />
      {!compact && "How it works"}
    </button>
  )
}
