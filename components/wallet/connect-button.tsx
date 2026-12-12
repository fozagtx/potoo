"use client"

import { useModal } from "connectkit"
import { Wallet } from "lucide-react"
import { useState } from "react"
import { useAccount } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { APP_NAME } from "@/components/app-shell/nav-items"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { confirmNotUsPerson, useNotUsPerson } from "@/lib/residency"

/** Connect (after the US check), switch network, or open the account, depending on where the visitor is. */
export function ConnectButton({ size = "default", className }: { size?: "default" | "lg"; className?: string }) {
  const { address, chainId, isConnected, isReconnecting } = useAccount()
  const { setOpen, openProfile, openSwitchNetworks } = useModal()
  const notUsPerson = useNotUsPerson()
  const [asking, setAsking] = useState(false)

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
    <>
      <Button size={size} className={className} disabled={isReconnecting} onClick={() => (notUsPerson ? setOpen(true) : setAsking(true))}>
        <Wallet aria-hidden="true" />
        Connect wallet
      </Button>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Before you connect</DialogTitle>
            <DialogDescription>
              {APP_NAME} is not for US persons. That means US citizens, US residents, and anyone in the United States.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => {
                confirmNotUsPerson()
                setAsking(false)
                setOpen(true)
              }}
            >
              I am not a US person
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
