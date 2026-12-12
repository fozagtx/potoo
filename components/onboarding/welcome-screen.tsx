"use client"

import { useCreateWallet, usePrivy } from "@privy-io/react-auth"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { useAccount } from "wagmi"

import { useAccountLoaded } from "@/components/onboarding/get-started"
import { WelcomeView } from "@/components/onboarding/welcome-view"
import { Button } from "@/components/ui/button"

const STEP_MS = 900
const SLOW_MS = 12_000

/** Follows the real sign-in: the email, then the wallet, then the first read of the balances. */
export function WelcomeScreen() {
  const router = useRouter()
  const wanted = useSearchParams().get("next")
  const next = wanted?.startsWith("/app") ? wanted : "/app"
  const { ready, authenticated, user } = usePrivy()
  const { createWallet } = useCreateWallet()
  const { address } = useAccount()
  const loaded = useAccountLoaded()
  const [shown, setShown] = useState(0)
  const [slow, setSlow] = useState(false)
  const [problem, setProblem] = useState(false)

  const real = !authenticated ? 0 : !address ? 1 : !loaded ? 2 : 3
  useEffect(() => {
    if (shown >= real) return
    const timer = setTimeout(() => setShown(shown + 1), STEP_MS)
    return () => clearTimeout(timer)
  }, [shown, real])
  useEffect(() => router.prefetch(next), [router, next])
  useEffect(() => {
    if (shown < 3) return
    const timer = setTimeout(() => router.replace(next), STEP_MS)
    return () => clearTimeout(timer)
  }, [shown, router, next])
  // Opened without signing in: the app pages have the sign-in button.
  useEffect(() => {
    if (ready && !authenticated) router.replace(next)
  }, [ready, authenticated, router, next])
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS)
    return () => clearTimeout(timer)
  }, [])

  const email = user?.email?.address
  return (
    <WelcomeView done={shown} steps={[email ? `Signed in as ${email}` : "Signing you in", "Making your wallet", "Reading your balances"]}>
      {slow && shown < 3 && (
        <div className="mt-6 border-t border-border pt-6">
          <p className="text-[15px] text-muted">{problem ? "Your wallet couldn't be made. Reload the page to try again." : "This is taking longer than usual."}</p>
          {real === 1 && !problem ? (
            <Button className="mt-4" onClick={() => void createWallet().catch(() => setProblem(true))}>Make my wallet now</Button>
          ) : real === 2 ? (
            <Button className="mt-4" onClick={() => router.replace(next)}>Go to my dashboard</Button>
          ) : (
            <Button className="mt-4" onClick={() => window.location.reload()}>Reload</Button>
          )}
        </div>
      )}
    </WelcomeView>
  )
}
