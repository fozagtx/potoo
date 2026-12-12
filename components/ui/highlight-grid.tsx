"use client"

// Adapted from VengeanceUI's highlight-grid (MIT, github.com/Ashutoshx7/VengeanceUI).
import { useCallback, useEffect, useRef } from "react"

import { cn } from "@/lib/utils"

export type Cell = { label: string; text?: string; value?: string }

/** Cells with one yellow highlight that glides to whichever the pointer is on. */
export function HighlightGrid({ rows, className }: { rows: Cell[][]; className?: string }) {
  const grid = useRef<HTMLDivElement>(null)
  const highlight = useRef<HTMLDivElement>(null)
  const active = useRef<HTMLElement | null>(null)

  const moveTo = useCallback((el: HTMLElement | null) => {
    const h = highlight.current
    const g = grid.current
    if (!h || !g || !el) return
    active.current = el
    const rect = el.getBoundingClientRect()
    const box = g.getBoundingClientRect()
    h.style.transform = `translate(${rect.left - box.left - g.clientLeft}px, ${rect.top - box.top - g.clientTop}px)`
    h.style.width = `${rect.width}px`
    h.style.height = `${rect.height}px`
    h.style.opacity = "1"
  }, [])

  // Start on the first cell, and stay aligned when the grid changes size.
  useEffect(() => {
    const g = grid.current
    if (!g) return
    const observer = new ResizeObserver(() => moveTo(active.current ?? g.querySelector<HTMLElement>("[data-cell]")))
    observer.observe(g)
    return () => observer.disconnect()
  }, [moveTo])

  return (
    <div ref={grid} className={cn("relative flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border", className)}>
      <div ref={highlight} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 bg-main opacity-0 transition-[transform,width,height] duration-250 ease-out motion-reduce:transition-none" />
      {rows.map((row, i) => (
        <div key={i} className="flex flex-1 divide-border max-sm:flex-col max-sm:divide-y sm:divide-x">
          {row.map((cell) => (
            <div key={cell.label} data-cell="" onPointerEnter={(e) => moveTo(e.currentTarget)} className="relative flex flex-1 basis-0 flex-col justify-between gap-4 p-5 max-sm:flex-row max-sm:items-center">
              <div>
                <p className="font-medium">{cell.label}</p>
                {cell.text && <p className="mt-1 text-[15px] leading-snug text-ink/75">{cell.text}</p>}
              </div>
              {cell.value && <p className="font-display text-3xl font-semibold tracking-tight tabular-nums">{cell.value}</p>}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
