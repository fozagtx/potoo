"use client"

import { useId } from "react"
import { formatUnits, parseUnits } from "viem"

import { Input } from "@/components/ui/input"

/** The typed amount in raw units, or null when it isn't a number the token can hold. */
export function parseAmount(text: string, decimals: number): bigint | null {
  if (text.trim() === "") return 0n
  if (!/^\d*\.?\d*$/.test(text.trim()) || text.trim() === ".") return null
  if ((text.split(".")[1]?.length ?? 0) > decimals) return null
  return parseUnits(text.trim(), decimals)
}

export function AmountField({ label, value, onChange, balance, decimals, problem }: {
  label: string; value: string; onChange: (v: string) => void; balance: bigint | undefined; decimals: number; problem?: string | null
}) {
  const id = useId()
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[15px] font-medium">{label}</label>
        {balance !== undefined && (
          <button type="button" onClick={() => onChange(formatUnits(balance, decimals))} className="min-h-8 cursor-pointer text-sm text-muted underline underline-offset-4 hover:text-ink">
            Use all {formatUnits(balance, decimals)}
          </button>
        )}
      </div>
      <Input id={id} inputMode="decimal" autoComplete="off" placeholder="0" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(problem)} aria-describedby={problem ? `${id}-problem` : undefined} />
      {problem && <p id={`${id}-problem`} className="mt-1 text-sm text-red">{problem}</p>}
    </div>
  )
}
