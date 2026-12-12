import type { Metadata } from "next"

import { Faucet } from "@/components/night/faucet"
import { WhatsReal } from "@/components/night/whats-real"

export const metadata: Metadata = { title: "Test tokens | Potoo" }

export default function Page() {
  return (
    <>
      <h1 className="text-5xl font-semibold sm:text-6xl">Get test tokens</h1>
      <p className="mt-4 mb-10 max-w-2xl text-[17px] text-muted">Potoo runs on a test network, so it uses test tokens with no value. Claim some to try it.</p>
      <Faucet />
      <div className="mt-16"><WhatsReal /></div>
    </>
  )
}
