"use client"

import { useId } from "react"

import { cn } from "@/lib/utils"

/** A labelled slider that shows its value in words. */
export function SliderField({ label, hint, value, display, min, max, step, onChange, className }: {
  label: string; hint?: string; value: number; display: string; min: number; max: number; step: number; onChange: (v: number) => void; className?: string
}) {
  const id = useId()
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-[15px] font-medium">{label}</label>
        <output htmlFor={id} className="font-medium tabular-nums">{display}</output>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={display} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 h-11 w-full cursor-pointer accent-ink" />
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  )
}

/** A short row of choices, where one is always on. */
export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-2 text-[15px] font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn("flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-[15px] font-medium has-focus-visible:ring-2 has-focus-visible:ring-ink has-focus-visible:ring-offset-2", o.value === value ? "border-ink bg-ink text-white" : "border-outline bg-card hover:bg-tile")}
          >
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
