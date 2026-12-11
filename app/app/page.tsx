import type { Metadata } from "next"

import { MarketTable } from "@/components/app-shell/market-table"
import { WalletCard } from "@/components/wallet/wallet-card"
import { getQuotes } from "@/lib/stocks"

export const metadata: Metadata = { title: "Dashboard | Potoo" }

export default async function Dashboard() {
  const quotes = await getQuotes()
  return (
    <>
      <h1 className="text-5xl font-semibold sm:text-6xl">Tonight</h1>
      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[380px_1fr]">
        <section aria-labelledby="vault">
          <h2 id="vault" className="mb-3 text-xl font-semibold tracking-tight">Your vault</h2>
          <WalletCard reason="Connect a wallet to open a vault and set the agent's limits.">
            <p className="font-medium">No vault yet</p>
            <p className="mt-1 text-[15px] text-muted">The vault contract isn&apos;t on Base Sepolia yet. You can open one when it is.</p>
          </WalletCard>
        </section>
        <section aria-labelledby="gaps">
          <h2 id="gaps" className="mb-3 text-xl font-semibold tracking-tight">Pool against feed</h2>
          <MarketTable quotes={quotes} />
        </section>
      </div>
    </>
  )
}
