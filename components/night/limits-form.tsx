"use client"

import { useState } from "react"
import { zeroAddress, type Address } from "viem"

import { SliderField } from "@/components/night/field"
import { TxStatus } from "@/components/night/tx-status"
import { Button } from "@/components/ui/button"
import { factoryAbi, vaultAbi } from "@/lib/abi"
import { contracts } from "@/lib/contracts"
import { percentOfBps, percentOfTicks, usd } from "@/lib/format"
import type { Limits } from "@/lib/night/rules"
import { useTransaction } from "@/lib/use-transaction"

/** The four choices. Makes the vault when there is none, or changes the limits on the one there is. */
export function LimitsForm({ vault, current }: { vault: Address | null; current?: Limits }) {
  const [capUsd, setCap] = useState(current?.capUsd ?? 1000)
  const [maxWidth, setWidth] = useState(current?.maxWidth ?? 800)
  const [maxDriftBps, setDrift] = useState(current?.maxDriftBps ?? 150)
  const { state, run, busy } = useTransaction()
  const limits = { capUsdc: BigInt(Math.round(capUsd * 1e6)), maxWidth, maxDriftBps }

  return (
    <form
      className="rounded-2xl border border-border bg-card p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault()
        void run(
          vault
            ? { label: "Change the limits", call: () => ({ address: vault, abi: vaultAbi, functionName: "setLimits", args: [limits] }) }
            : { label: "Open your vault", call: () => ({ address: contracts!.factory, abi: factoryAbi, functionName: "createVault", args: [contracts!.agent ?? zeroAddress, limits] }) },
        )
      }}
    >
      <h2 className="mb-5 text-xl font-semibold tracking-tight">{vault ? "Limits" : "Set your limits"}</h2>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div>
          <p className="text-[15px] font-medium">Stock</p>
          <p className="mt-2 flex items-center gap-3 font-medium">
            {/* eslint-disable-next-line @next/next/no-img-element -- local icon */}
            <img src="/stocks/GOOGLc.png" alt="" className="size-9 rounded-xl" />
            Alphabet, test token
          </p>
          <p className="mt-2 text-sm text-muted">Potoo starts with one stock.</p>
        </div>
        <SliderField label="Most it may use" value={capUsd} display={usd(capUsd)} min={50} max={10_000} step={50} onChange={setCap} hint="Counted when a range is opened. The rest stays in your vault." />
        <SliderField label="Max width" value={maxWidth} display={percentOfTicks(maxWidth)} min={200} max={2000} step={20} onChange={setWidth} hint="Wider is safer in big moves, but earns less per trade." />
        <SliderField label="Max drift" value={maxDriftBps} display={percentOfBps(maxDriftBps)} min={25} max={500} step={5} onChange={setDrift} hint="If the pool is further than this from the feed, Potoo leaves until the next open." />
      </div>
      <Button type="submit" disabled={busy} className="mt-6">{vault ? "Save limits" : "Open vault"}</Button>
      <TxStatus state={state} done={vault ? "Limits saved." : "Your vault is open."} />
    </form>
  )
}
