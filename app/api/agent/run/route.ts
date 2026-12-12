import "server-only"

import { createHash, timingSafeEqual } from "node:crypto"

import { contracts } from "@/lib/contracts"
import { agentDeps } from "@/worker/deps"
import { readMainnet } from "@/worker/mainnet"
import { runOnce } from "@/worker/run"

export const maxDuration = 300

const digest = (text: string) => createHash("sha256").update(text).digest()

/** One run of the agent. The scheduler calls this every five minutes with CRON_SECRET; nobody else can. */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET
  const given = request.headers.get("authorization") ?? ""
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return Response.json({ error: "Not allowed" }, { status: 401 })
  }
  // Without a shared log, two runs could not see each other.
  if (!contracts || (process.env.VERCEL && !process.env.DATABASE_URL)) {
    return Response.json({ error: "The agent has no contracts or no database" }, { status: 503 })
  }
  try {
    const { mirrored, visits, errors, ...rest } = await runOnce(await agentDeps(contracts), await readMainnet())
    const done = visits.map(({ vault, entry }) => ({ vault, state: entry.state, action: entry.action, status: entry.status }))
    return Response.json({ ...rest, mirrored, visits: done, errors })
  } catch (error) {
    console.error("Agent run failed", error)
    return Response.json({ error: "The run failed" }, { status: 500 })
  }
}
