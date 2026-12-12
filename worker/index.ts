/**
 * Potoo's worker. Runs on Base Sepolia: `bun run worker` keeps going, `bun run worker --once` does one run.
 * It needs KEEPER_PRIVATE_KEY, AGENT_PRIVATE_KEY, BASE_RPC_URL and BASE_SEPOLIA_RPC_URL, and DATABASE_URL in production.
 */
import { createPublicClient, http, type Hex, type PublicClient } from "viem"
import { baseSepolia } from "viem/chains"

import { contracts as deployed, type Contracts } from "../lib/contracts"
import { getStore } from "../lib/db/store"
import { readMainnet } from "./mainnet"
import { runOnce, TICK_SECONDS } from "./run"
import { localSender } from "./send"

const need = (name: string) => process.env[name] || exit(`${name} is not set`)
function exit(message: string): never {
  console.error(message)
  process.exit(1)
}

// A rehearsal on a local fork keeps its addresses in a different file.
const contracts = process.env.DEPLOYMENT_FILE ? ((await Bun.file(process.env.DEPLOYMENT_FILE).json()) as Contracts) : deployed
if (!contracts) exit("Potoo is not deployed yet: deployments/84532.json has no addresses")

const rpcUrl = need("BASE_SEPOLIA_RPC_URL")
const client = createPublicClient({ chain: baseSepolia, transport: http(rpcUrl, { retryCount: 5, retryDelay: 500 }) }) as PublicClient
if ((await client.getChainId()) !== baseSepolia.id) exit("BASE_SEPOLIA_RPC_URL is not Base Sepolia")

const deps = {
  client, contracts, store: getStore(),
  keeper: localSender(need("KEEPER_PRIVATE_KEY") as Hex, baseSepolia, rpcUrl),
  agent: localSender(need("AGENT_PRIVATE_KEY") as Hex, baseSepolia, rpcUrl),
}

async function run() {
  const result = await runOnce(deps, await readMainnet())
  const { skipped, mirrored, visits, errors } = result as { skipped?: string } & typeof result
  console.log(
    new Date().toISOString(),
    skipped ?? ([...mirrored, ...visits.map((v) => `${v.vault} ${v.entry.state}: ${v.entry.action} (${v.entry.status}${v.entry.error ? `: ${v.entry.error}` : ""})`), ...errors].join("; ") || "nothing to do"),
  )
}

if (process.argv.includes("--once")) {
  await run()
  await deps.store.close()
} else {
  for (;;) {
    await run().catch((error) => console.error(new Date().toISOString(), "Run failed, trying again next time:", error instanceof Error ? error.message : error))
    await new Promise((r) => setTimeout(r, TICK_SECONDS * 1000 - (Date.now() % (TICK_SECONDS * 1000)) + 5000))
  }
}
