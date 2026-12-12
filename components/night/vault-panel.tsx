"use client"

import { ActionGate } from "@/components/night/action-gate"
import { DepositForm } from "@/components/night/deposit-form"
import { LimitsForm } from "@/components/night/limits-form"
import { Notice } from "@/components/night/notice"
import { MarketLine, VaultNumbers, WorkerLine } from "@/components/night/vault-status"
import { WithdrawForm } from "@/components/night/withdraw-form"
import { useVault } from "@/lib/use-vault"

export function VaultPanel() {
  return (
    <ActionGate reason="Connect a wallet to open a vault and set the agent's limits.">
      <Vault />
    </ActionGate>
  )
}

function Vault() {
  const { address, state, isError } = useVault()
  if (isError && !state) return <Notice title="Your vault can't be read">Base Sepolia isn&apos;t answering. Nothing has changed. Try again in a minute.</Notice>
  if (address === undefined) return <p className="text-muted">Looking for your vault.</p>
  if (address === null) return <LimitsForm vault={null} />
  if (!state) return <p className="text-muted">Reading your vault.</p>
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div><VaultNumbers vault={state} /></div>
        <MarketLine />
        <WorkerLine vault={state} />
      </div>
      <DepositForm vault={address} />
      <LimitsForm vault={address} current={state.limits} />
      <WithdrawForm vault={state} />
    </div>
  )
}
