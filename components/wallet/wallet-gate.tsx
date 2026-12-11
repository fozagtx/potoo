"use client"

import { useAccount } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { ConnectButton } from "@/components/wallet/connect-button"

/** Shows children only once a wallet is connected on Base Sepolia. */
export function WalletGate({ reason, children }: { reason: string; children: React.ReactNode }) {
  const { isConnected, chainId } = useAccount()
  if (isConnected && chainId === baseSepolia.id) return children
  return (
    <div className="flex min-h-56 flex-col items-start justify-between gap-8 rounded-2xl border border-border bg-card p-6">
      <p className="max-w-sm text-[17px] text-muted">{isConnected ? "This app runs on Base Sepolia, a test network." : reason}</p>
      <ConnectButton />
    </div>
  )
}
