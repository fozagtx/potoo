import { isAddress } from "viem"

import { getStore } from "@/lib/db/store"

/** The worker's last sign of life, and its last visit to one vault. */
export async function GET(request: Request) {
  const vault = new URL(request.url).searchParams.get("vault")
  if (vault !== null && !isAddress(vault)) return Response.json({ error: "Not an address" }, { status: 400 })
  try {
    const store = getStore()
    const [beat, latest] = await Promise.all([store.lastBeat(), vault ? store.latest(vault.toLowerCase()) : null])
    return Response.json({ beat, latest, now: Math.floor(Date.now() / 1000) })
  } catch (error) {
    console.error("Status could not be read", error)
    return Response.json({ error: "The log can't be read" }, { status: 503 })
  }
}
