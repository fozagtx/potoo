"use client"

import { useModal } from "connectkit"
import { Wallet } from "lucide-react"
import { useAccount } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { Button } from "@/components/ui/button"

/** Connect, switch network, or open the account, depending on where the visitor is. */
export function ConnectButton({ size = "default", className }: { size?: "default" | "lg"; className?: string }) {
  const { address, chainId, isConnected, isReconnecting } = useAccount()
  const { setOpen, openProfile, openSwitchNetworks } = useModal()

  if (isConnected && chainId !== baseSepolia.id) {
    return (
      <Button variant="highlight" size={size} className={className} onClick={openSwitchNetworks}>
        Switch to Base Sepolia
      </Button>
    )
  }
  if (isConnected && address) {
    return (
      <Button variant="neutral" size={size} className={className} onClick={openProfile} aria-label={`Wallet ${address}`}>
        <span className="size-2 rounded-full bg-green" aria-hidden="true" />
        <span className="tabular-nums">{`${address.slice(0, 6)}…${address.slice(-4)}`}</span>
      </Button>
    )
  }
  return (
    <Button size={size} className={className} disabled={isReconnecting} onClick={() => setOpen(true)}>
      <Wallet aria-hidden="true" />
      Connect wallet
    </Button>
  )
}
