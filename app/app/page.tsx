import type { Metadata } from "next"

import { MarketTable } from "@/components/app-shell/market-table"
import { StockNewsList } from "@/components/app-shell/stock-news"
import { VaultStatus } from "@/components/night/vault-status"
import { GetStarted } from "@/components/onboarding/get-started"
import { WalletCard } from "@/components/wallet/wallet-card"
import { getQuotes } from "@/lib/stocks"
import { getStockNews } from "@/lib/stocks-api"

export const metadata: Metadata = { title: "Dashboard | Potoo" }

export default async function Dashboard() {
  const [quotes, news] = await Promise.all([getQuotes(), getStockNews()])
  return (
    <>
      <h1 className="text-5xl font-semibold sm:text-6xl">Tonight</h1>
      <GetStarted />
      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[380px_1fr]">
        <section aria-labelledby="vault">
          <h2 id="vault" className="mb-3 text-xl font-semibold tracking-tight">Your vault</h2>
          <WalletCard reason="Sign in to open a vault and set the agent's limits.">
            <VaultStatus />
          </WalletCard>
        </section>
        <section aria-labelledby="gaps">
          <h2 id="gaps" className="mb-3 text-xl font-semibold tracking-tight">Pool against feed</h2>
          <MarketTable quotes={quotes} />
          <h2 className="mt-8 mb-3 text-xl font-semibold tracking-tight">Dividends and freezes</h2>
          <StockNewsList news={news} />
        </section>
      </div>
    </>
  )
}
