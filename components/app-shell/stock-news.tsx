import type { StockNews } from "@/lib/stocks-api"

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })

/** Freezes and dividends for each stock token, from Base's Tokenized Stocks API. */
export function StockNewsList({ news }: { news: StockNews[] | null }) {
  if (!news) return <p className="rounded-2xl border border-border bg-card p-6 text-muted">Stock news can&apos;t be read right now. Try again in a minute.</p>
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
      {news.map((n) => (
        <li key={n.symbol} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-4 sm:px-6">
          <span className="font-medium">{n.name}</span>
          <span className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[15px]">
            {n.dividend && <span className="rounded-full bg-main px-3 py-1 text-sm">Dividend announced {day.format(new Date(n.dividend.announcedAt))}</span>}
            <span className={n.frozen ? "text-red" : "text-green"}>{n.frozen ? "Frozen" : "Not frozen"}</span>
            <a href={n.prospectus} target="_blank" rel="noreferrer" className="underline underline-offset-4">Legal document</a>
          </span>
        </li>
      ))}
    </ul>
  )
}
