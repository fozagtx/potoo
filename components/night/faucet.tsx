"use client"

import { zeroAddress, type Address } from "viem"
import { useAccount, useReadContracts } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { ActionGate } from "@/components/night/action-gate"
import { TxStatus } from "@/components/night/tx-status"
import { Button } from "@/components/ui/button"
import { tokenAbi } from "@/lib/abi"
import { contracts } from "@/lib/contracts"
import { tokens } from "@/lib/format"
import { useTransaction } from "@/lib/use-transaction"
import { useNow } from "@/lib/use-vault"

export function Faucet() {
  return (
      <ActionGate reason="Sign in to claim test tokens.">
        <div className="grid gap-6 md:grid-cols-2">
          <ClaimCard token={contracts?.stock ?? zeroAddress} name="Test Alphabet" unit={1e8} />
          <ClaimCard token={contracts?.usdc ?? zeroAddress} name="Test USDC" unit={1e6} />
        </div>
        {process.env.NEXT_PUBLIC_PRIVY_SPONSOR_GAS !== "true" && <p className="mt-4 text-[15px] text-muted">
          You also need a little test ETH for gas. <a href="https://docs.base.org/base-chain/network-information/network-faucets" target="_blank" rel="noreferrer" className="font-medium text-ink underline underline-offset-4">Base lists free faucets here.</a>
        </p>}
      </ActionGate>
  )
}

function ClaimCard({ token, name, unit }: { token: Address; name: string; unit: number }) {
  const { address } = useAccount()
  const now = useNow()
  const { state, run, busy } = useTransaction()
  const read = { address: token, abi: tokenAbi, chainId: baseSepolia.id } as const
  const who = [address ?? zeroAddress] as const
  const { data, isError } = useReadContracts({
    allowFailure: false,
    contracts: [{ ...read, functionName: "balanceOf", args: who }, { ...read, functionName: "faucetAmount" }, { ...read, functionName: "nextClaimAt", args: who }],
  })
  const wait = data && now !== undefined ? Number(data[2]) - now : 0
  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 className="text-xl font-semibold tracking-tight">{name}</h2>
      <p className="mt-1 mb-5 text-[15px] text-muted">{isError ? "Can't be read right now." : data ? `You have ${tokens(Number(data[0]) / unit)}. Each claim gives ${tokens(Number(data[1]) / unit)}.` : "Loading."}</p>
      <Button disabled={busy || !data || wait > 0} onClick={() => void run({ label: `Claim ${name}`, call: () => ({ address: token, abi: tokenAbi, functionName: "claim" }) })}>
        {wait > 0 ? `Again in ${Math.max(1, Math.floor(wait / 60))} min` : "Claim"}
      </Button>
      <TxStatus state={state} done="Claimed." />
    </div>
  )
}
