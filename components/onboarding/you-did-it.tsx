"use client"

import { X } from "lucide-react"
import Link from "next/link"
import { useState, useSyncExternalStore } from "react"

import { APP_NAME } from "@/components/app-shell/nav-items"
import { Cheer } from "@/components/fx/cheer"
import { buttonVariants } from "@/components/ui/button"

const KEY = `${APP_NAME.toLowerCase()}:cheered`
const nothing = () => () => {}

function seen() {
  try {
    return localStorage.getItem(KEY) === "yes"
  } catch {
    return false
  }
}

/** Shown when the last first step is done, until the person closes it. */
export function YouDidIt({ title, text, art, href, cta }: { title: string; text: string; art: React.ReactNode; href: string; cta: string }) {
  const before = useSyncExternalStore(nothing, seen, () => true)
  const [closed, setClosed] = useState(false)
  if (before || closed) return null
  return (
    <section aria-labelledby="you-did-it" className="relative mt-8 flex flex-wrap items-center gap-x-8 gap-y-5 rounded-[28px] bg-main p-6 sm:p-8">
      <span className="absolute top-1/2 left-1/2"><Cheer /></span>
      {art}
      <div className="min-w-60 flex-1">
        <h2 id="you-did-it" className="text-4xl font-semibold text-balance sm:text-5xl">{title}</h2>
        <p className="mt-3 max-w-xl text-[17px]">{text}</p>
        <Link href={href} className={buttonVariants({ className: "mt-5" })}>{cta}</Link>
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={() => {
          try {
            localStorage.setItem(KEY, "yes")
          } catch {}
          setClosed(true)
        }}
        className="absolute top-4 right-4 flex size-11 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-white/60 focus-visible:ring-2 focus-visible:ring-ink"
      >
        <X className="size-5" aria-hidden="true" />
      </button>
    </section>
  )
}
