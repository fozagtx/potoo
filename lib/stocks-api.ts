import { cacheLife } from "next/cache"

import { STOCKS } from "@/lib/stocks"

// Base's Tokenized Stocks API. Public, no key: docs.base.org/sdks/tokenized-stocks/overview
const API = "https://api.coinbase.com/v1/tokenized-stocks"
const TRANSFER = 0 // the paused_features number for transfers

export type StockNews = { symbol: string; name: string; frozen: boolean; dividend: { announcedAt: string } | null; prospectus: string }

type Token = { symbol: string; paused_features?: number[] }
type CorporateAction = { description?: string; status: string; announced_at?: string }

async function read<T>(path: string): Promise<T> {
  const response = await fetch(API + path, { signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  return response.json()
}

/** Whether each stock token is frozen, and any dividend on the way. Null when the API can't be read. */
export async function getStockNews(): Promise<StockNews[] | null> {
  "use cache"
  cacheLife("minutes")
  try {
    const [{ tokens }, ...actions] = await Promise.all([
      read<{ tokens: Token[] }>("?page_size=500"),
      ...STOCKS.map((s) => read<{ corporate_actions?: CorporateAction[] }>(`/corporate-actions?ticker=${s.symbol}`)),
    ])
    return STOCKS.map((s, i) => {
      const token = tokens.find((t) => t.symbol === s.symbol)
      if (!token) throw new Error(`${s.symbol} is missing from the list`)
      const next = actions[i].corporate_actions?.find((a) => a.status === "CORPORATE_ACTION_STATUS_ANNOUNCED" && a.description === "Cash Dividend")
      return {
        symbol: s.symbol,
        name: s.name,
        frozen: token.paused_features?.includes(TRANSFER) ?? false,
        dividend: next?.announced_at ? { announcedAt: next.announced_at } : null,
        prospectus: `${API}/prospectus/${s.symbol}`,
      }
    })
  } catch (error) {
    console.error("Could not read Base's stocks API", error)
    return null
  }
}
