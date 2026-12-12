"use client"

import Link from "next/link"
import { zeroAddress } from "viem"

import { buttonVariants } from "@/components/ui/button"
import { contracts, explorer } from "@/lib/contracts"
import { ago, nyClock, tokens, usd } from "@/lib/format"
import { tokensIn } from "@/lib/night/log"
import { priceAt, valueOf } from "@/lib/night/lp"
import { marketPhase, nextOpen } from "@/lib/night/market"
import type { VaultState } from "@/lib/night/vault"
import { useNow, useVault, useWorker } from "@/lib/use-vault"

const PHASE = { open: "Open", closed: "Closed", preopen: "Opens soon" } as const

/** Is New York trading, and when does that change? */
export function MarketLine() {
  const now = useNow()
  if (now === undefined) return <p className="text-[15px] text-muted">Checking the market.</p>
  const phase = marketPhase(now)
  return (
    <p className="flex items-center gap-2 text-[15px]">
      <span className={`size-2 shrink-0 rounded-full ${phase === "open" ? "bg-green" : "bg-outline"}`} aria-hidden="true" />
      <span>US market: <span className="font-medium">{PHASE[phase]}</span>{phase !== "open" && `, opens ${nyClock(nextOpen(now))} New York time`}</span>
    </p>
  )
}

/** What the worker is doing about this vault, including when it is doing nothing at all. */
export function WorkerLine({ vault }: { vault: VaultState }) {
  const worker = useWorker(vault.address)
  if (vault.agent === zeroAddress) return <p className="text-[15px]">The agent is switched off. Nobody is watching this vault.</p>
  if (worker.isError) return <p className="text-[15px] text-red">Potoo&apos;s log can&apos;t be read, so we can&apos;t tell if it is awake. You can still withdraw.</p>
  if (worker.offline === undefined) return <p className="text-[15px] text-muted">Checking on Potoo.</p>
  if (worker.offline) {
    return (
      <p className="text-[15px] text-red">
        Potoo is offline{worker.secondsAgo !== undefined && `, last seen ${ago(worker.secondsAgo)}`}. Nothing is being watched or moved. You can still withdraw.
      </p>
    )
  }
  const { position, idle } = vault.holdings
  const latest = !position && idle.stock === 0 && idle.usdc === 0 ? "Your vault is empty, so there is nothing to do."
    : !worker.latest ? "It hasn't visited this vault yet."
    : worker.latest.error ? `The last move failed: ${worker.latest.error}` : worker.latest.reason
  return (
    <div className="text-[15px]">
      <p className="flex items-center gap-2"><span className="size-2 shrink-0 rounded-full bg-green" aria-hidden="true" />Potoo is awake, last check {ago(worker.secondsAgo!)}</p>
      <p className="mt-1 text-muted">{latest}</p>
    </div>
  )
}

export function VaultNumbers({ vault }: { vault: VaultState }) {
  const { position, idle } = vault.holdings
  const inside = tokensIn(vault.holdings, vault.poolPrice)
  const fees = position ? valueOf(position.fees, vault.poolPrice) : 0
  const rows = [
    ["Range", position ? `${usd(priceAt(position.lo))} to ${usd(priceAt(position.hi))}` : "None open"],
    ["Pool price", usd(vault.poolPrice)],
    ["Alphabet", tokens(inside.stock)],
    ["Dollars", usd(inside.usdc)],
    ["Waiting in the vault", usd(valueOf(idle, vault.poolPrice))],
    ["Fees not collected yet", position ? usd(fees) : "None"],
  ]
  return (
    <>
      <p className="text-sm text-muted">In your vault, in test tokens</p>
      <p className="mt-1 font-display text-4xl font-semibold tracking-tight tabular-nums">{usd(valueOf(inside, vault.poolPrice) + fees)}</p>
      <dl className="mt-4 divide-y divide-border text-[15px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

/** The dashboard's vault card. Goes inside WalletCard. */
export function VaultStatus() {
  const { address, state, isError } = useVault()
  if (!contracts) {
    return (
      <>
        <p className="font-medium">No vault yet</p>
        <p className="mt-1 mb-3 text-[15px] text-muted">The vault contract isn&apos;t on Base Sepolia yet. You can open one when it is.</p>
        <MarketLine />
      </>
    )
  }
  if (isError) return <p className="text-[15px] text-red">Your vault can&apos;t be read right now. Try again in a minute.</p>
  if (address === undefined || (address && !state)) return <p className="text-[15px] text-muted">Looking for your vault.</p>
  if (!address || !state) {
    return (
      <>
        <p className="font-medium">No vault yet</p>
        <p className="mt-1 text-[15px] text-muted">Set your limits and open one.</p>
        <div className="my-4"><MarketLine /></div>
        <Link href="/app/rules" className={buttonVariants()}>Open a vault</Link>
      </>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <div><VaultNumbers vault={state} /></div>
      <MarketLine />
      <WorkerLine vault={state} />
      <div className="flex flex-wrap gap-3">
        <Link href="/app/rules" className={buttonVariants()}>Manage</Link>
        <a href={`${explorer}/address/${address}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "neutral" })}>View contract</a>
      </div>
    </div>
  )
}
