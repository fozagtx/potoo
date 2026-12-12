import { isAddress } from "viem"

import { getStore } from "@/lib/db/store"
import { nightOf } from "@/lib/night/market"

const AFTER_OPEN_SECONDS = 15 * 60

/** The log of one vault for one night. `at` is any moment in that night; without it, the latest night. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const vault = params.get("vault") ?? ""
  const now = Math.floor(Date.now() / 1000)
  const at = Number(params.get("at") ?? now)
  if (!isAddress(vault) || !Number.isSafeInteger(at) || at < 1_790_000_000 || at > now) {
    return Response.json({ error: "Not a vault or a night" }, { status: 400 })
  }
  try {
    const key = vault.toLowerCase()
    const night = nightOf(at)
    const store = getStore()
    const [entries, text] = await Promise.all([store.entries(key, night.close, night.open + AFTER_OPEN_SECONDS), store.report(key, night.close)])
    return Response.json({ night, entries, text, now })
  } catch (error) {
    console.error("Report could not be read", error)
    return Response.json({ error: "The log can't be read" }, { status: 503 })
  }
}
