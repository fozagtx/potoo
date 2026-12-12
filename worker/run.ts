import type { Address, PublicClient } from "viem"

import { factoryAbi } from "../lib/abi"
import type { Contracts } from "../lib/contracts"
import type { Store } from "../lib/db/store"
import { buildReport, type LogEntry } from "../lib/night/log"
import { nightOf } from "../lib/night/market"
import { readVault } from "../lib/night/vault"
import { visitVault } from "./agent"
import { writeReport } from "./explain"
import { gapBps, mirror, MIRROR_BPS } from "./keeper"
import type { Market } from "./mainnet"
import type { Sender } from "./send"

export const TICK_SECONDS = 5 * 60
/** A night's report also covers the first minutes after the open, when Potoo settles into the day. */
export const AFTER_OPEN_SECONDS = 15 * 60
/** Anyone can make a vault and the agent pays gas for each, so there is a ceiling per run. */
const MAX_VAULTS = 25
const LOCK_SECONDS = 180

type Deps = { client: PublicClient; contracts: Contracts; store: Store; keeper: Sender; agent: Sender }

/** One full run: copy mainnet prices, then visit every vault that chose this agent. */
export async function runOnce({ client, contracts, store, keeper, agent }: Deps, market: Market) {
  const holder = crypto.randomUUID()
  const keepLock = async () => {
    if (!(await store.lock("run", holder, LOCK_SECONDS))) throw new Error("Another worker took over, so this one stopped")
  }
  if (!(await store.lock("run", holder, LOCK_SECONDS))) return { skipped: "Another run is still going", mirrored: [], visits: [], errors: [] }
  try {
    const errors: string[] = []
    const visits: { vault: string; entry: LogEntry }[] = []
    const vaults = await managedVaults(client, contracts, agent.address, errors)
    // With nobody to look after, copying prices would only burn gas.
    const mirrored = vaults.length > 0 ? await mirror(client, contracts, keeper, market) : []
    const tick = Math.floor(market.now / TICK_SECONDS) * TICK_SECONDS
    for (const address of vaults) {
      try {
        await keepLock()
        const vault = await readVault(client, contracts, address)
        if (gapBps(vault.poolPrice, market.poolPrice) > 2 * MIRROR_BPS) throw new Error("the test pool has not caught up with mainnet yet")
        const entry = await visitVault({ client, contracts, sender: agent, store, keepLock }, vault, market, tick)
        if (entry) visits.push({ vault: address, entry })
        await reportLastNight(store, address, market.now)
      } catch (error) {
        // One broken vault must not stop the others.
        errors.push(`${address}: ${messageOf(error)}`)
      }
    }
    await store.beat(errors.length ? `${errors.length} vault(s) could not be visited` : "ok")
    return { mirrored, visits, errors }
  } finally {
    await store.unlock("run", holder)
  }
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message.split("\n")[0] : String(error))

/** Vaults that chose this agent and hold something. */
async function managedVaults(client: PublicClient, contracts: Contracts, agent: Address, errors: string[]) {
  const factory = { address: contracts.factory, abi: factoryAbi } as const
  const count = Number(await client.readContract({ ...factory, functionName: "vaultCount" }))
  const vaults: Address[] = []
  for (let i = 0; i < count && vaults.length < MAX_VAULTS; i++) {
    const address = await client.readContract({ ...factory, functionName: "vaults", args: [BigInt(i)] })
    try {
      const { agent: chosen, holdings } = await readVault(client, contracts, address)
      const empty = !holdings.position && holdings.idle.stock === 0 && holdings.idle.usdc === 0
      if (chosen.toLowerCase() === agent.toLowerCase() && !empty) vaults.push(address)
    } catch (error) {
      errors.push(`${address}: ${messageOf(error)}`)
    }
  }
  return vaults
}

/** Once a night is over, write its report a single time. */
async function reportLastNight(store: Store, address: string, now: number) {
  const key = address.toLowerCase()
  const night = nightOf(now)
  const end = night.open + AFTER_OPEN_SECONDS
  if (now < end || now > end + 6 * 3600 || (await store.report(key, night.close))) return
  const report = buildReport(await store.entries(key, night.close, end))
  if (report) await store.saveReport(key, night.close, await writeReport(report))
}
