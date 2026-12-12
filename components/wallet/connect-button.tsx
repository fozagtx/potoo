"use client"

import { useConnectWallet, useLogin, usePrivy } from "@privy-io/react-auth"
import { Check, Copy, LogOut, Wallet } from "lucide-react"
import { useState } from "react"
import { useAccount, useSwitchChain } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { APP_NAME } from "@/components/app-shell/nav-items"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { confirmNotUsPerson, useNotUsPerson } from "@/lib/residency"

type Props = { size?: "default" | "lg"; className?: string }

/** Sign in (after the US check), switch network, or open the account, depending on where the visitor is. */
export function ConnectButton({ size = "default", className }: Props) {
  const { address, chainId, isConnected } = useAccount()
  const { switchChain } = useSwitchChain()
  const { ready, authenticated } = usePrivy()
  const { login } = useLogin()
  const { connectWallet } = useConnectWallet()
  const notUsPerson = useNotUsPerson()
  const [asking, setAsking] = useState(false)
  // Signed in with an outside wallet that is no longer connected: reconnect it, since a second login is refused.
  const start = () => (authenticated ? connectWallet() : login())

  if (authenticated && isConnected && chainId !== baseSepolia.id) {
    return (
      <Button variant="highlight" size={size} className={className} onClick={() => switchChain({ chainId: baseSepolia.id })}>
        Switch to Base Sepolia
      </Button>
    )
  }
  if (authenticated && isConnected && address) return <AccountButton address={address} size={size} className={className} />
  return (
    <>
      <Button size={size} className={className} disabled={!ready} onClick={() => (notUsPerson ? start() : setAsking(true))}>
        <Wallet aria-hidden="true" />
        Sign in
      </Button>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Before you sign in</DialogTitle>
            <DialogDescription>
              {APP_NAME} is not for US persons. That means US citizens, US residents, and anyone in the United States.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => {
                confirmNotUsPerson()
                setAsking(false)
                start()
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

function AccountButton({ address, size, className }: Props & { address: string }) {
  const { user, logout } = usePrivy()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const name = user?.email?.address ?? user?.google?.email
  return (
    <>
      <Button variant="neutral" size={size} className={className} onClick={() => setOpen(true)} aria-label={`Account ${address}`}>
        <span className="size-2 rounded-full bg-green" aria-hidden="true" />
        <span className="tabular-nums">{`${address.slice(0, 6)}…${address.slice(-4)}`}</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your account</DialogTitle>
            <DialogDescription>{name ? `Signed in as ${name}` : "Signed in with your wallet"}</DialogDescription>
          </DialogHeader>
          <p className="rounded-2xl bg-tile p-4 text-[15px] break-all">{address}</p>
          <DialogFooter>
            <Button
              variant="neutral"
              onClick={() =>
                void navigator.clipboard.writeText(address).then(() => {
                  setCopied(true)
                  setTimeout(() => setCopied(false), 2000)
                })
              }
            >
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? "Copied" : "Copy address"}
            </Button>
            <Button
              onClick={() => {
                setOpen(false)
                void logout()
              }}
            >
              <LogOut aria-hidden="true" />
              Sign out
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
