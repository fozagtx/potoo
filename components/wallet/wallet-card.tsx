"use client"

import { ArrowUpRight } from "lucide-react"
import { formatEther } from "viem"
import { useAccount, useBalance } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { dataSuffix } from "@/lib/attribution"
import { useSendCall } from "@/lib/use-send-call"
import { WalletGate } from "@/components/wallet/wallet-gate"

/** The connected wallet, its gas balance, and whatever the app adds below. */
export function WalletCard({ reason, children }: { reason: string; children?: React.ReactNode }) {
  const { address } = useAccount()
  const { freeGas } = useSendCall(dataSuffix)
  const balance = useBalance({ address, chainId: baseSepolia.id })
  const eth = balance.data ? Number(formatEther(balance.data.value)) : undefined
  return (
    <WalletGate reason={reason}>
      <div className="rounded-2xl border border-border bg-card p-6">
        <p className="text-sm text-muted">{freeGas ? "Your wallet" : "Gas on Base Sepolia"}</p>
        <p className="mt-1 font-display text-4xl font-semibold tracking-tight tabular-nums">
          {freeGas && address ? `${address.slice(0, 6)}…${address.slice(-4)}` : eth !== undefined ? `${eth.toFixed(4)} ETH` : balance.isError ? "Can't be read" : "Loading"}
        </p>
        {freeGas && <p className="mt-2 text-[15px] text-muted">We pay your transaction fees.</p>}
        {eth === 0 && !freeGas && <p className="mt-2 text-[15px] text-muted">You need a little test ETH to pay for transactions.</p>}
        <a
          href={`${baseSepolia.blockExplorers.default.url}/address/${address}`}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex min-h-11 items-center gap-1 text-[15px] font-medium underline decoration-outline underline-offset-4 hover:decoration-ink"
        >
          View wallet on Basescan
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
        {children && <div className="mt-4 border-t border-border pt-4">{children}</div>}
      </div>
    </WalletGate>
  )
}
