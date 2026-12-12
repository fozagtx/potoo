import { getQuotes } from "@/lib/stocks"

/** The prices on the page ask here for newer ones. Read from Base mainnet at most once a minute. */
export async function GET() {
  const quotes = await getQuotes()
  return Response.json(quotes, { status: quotes ? 200 : 503 })
}
