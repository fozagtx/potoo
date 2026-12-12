import type { Metadata } from "next"

import { Faucet } from "@/components/night/faucet"
import { WhatsReal } from "@/components/night/whats-real"
import { GetStarted } from "@/components/onboarding/get-started"

export const metadata: Metadata = { title: "Free test money | Potoo" }

export default function Page() {
  return (
    <>
      <h1 className="text-5xl font-semibold sm:text-6xl">Free test money</h1>
      <p className="mt-4 max-w-2xl text-[17px] text-muted">Potoo runs on a test network, so it uses test tokens with no value. Claim some to try it.</p>
      <GetStarted />
      <div className="mt-10"><Faucet /></div>
      <div className="mt-16"><WhatsReal /></div>
    </>
  )
}
