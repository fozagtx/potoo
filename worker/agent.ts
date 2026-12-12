import { encodeFunctionData, parseEventLogs, type PublicClient, type TransactionReceipt } from "viem"

import { vaultAbi } from "../lib/abi"
import type { Contracts } from "../lib/contracts"
import type { Store } from "../lib/db/store"
import type { LogEntry } from "../lib/night/log"
import { amountsAt, holds, liquidityFor, toPoolTicks, valueOf, type Amounts, type Range } from "../lib/night/lp"
import { decide } from "../lib/night/rules"
import { closeMinimums, minimums, raw, readVault, STOCK_UNIT, USDC_UNIT, type VaultState } from "../lib/night/vault"
import type { Market } from "./mainnet"
import { checkAgentCall, type Call } from "./policy"
import { sendAndWait, type Sender } from "./send"

/** How far the price may move between deciding and landing. */
const SLIPPAGE = 0.003
/** The vault counts the cap at the moment of opening, so leave a little room. */
const CAP_MARGIN = 0.99
const MIN_POSITION_USD = 1
const DEADLINE_SECONDS = 300

/** Builds the call that puts the vault's idle tokens in a range, or null when there is too little that fits. */
export function buildOpen(vault: VaultState, range: Range, now: number): Call | null {
  const price = vault.poolPrice
  let liquidity = liquidityFor(vault.holdings.idle, range, price)
  const value = valueOf(amountsAt(liquidity, range, price), Math.max(price, vault.feedPrice))
  const cap = vault.limits.capUsd * CAP_MARGIN
  if (value > cap) liquidity *= cap / value
  const wanted = amountsAt(liquidity, range, price)
  if (valueOf(wanted, price) < MIN_POSITION_USD) return null

  const least = minimums((p) => amountsAt(liquidityFor(wanted, range, p), range, p), price, SLIPPAGE)
  const [amount0Desired, amount1Desired] = raw(wanted, vault.stockIsToken0)
  const [amount0Min, amount1Min] = raw(least, vault.stockIsToken0)
  return {
    to: vault.address,
    data: encodeFunctionData({
      abi: vaultAbi,
      functionName: "open",
      args: [{ ...toPoolTicks(range, vault.stockIsToken0), amount0Desired, amount1Desired, amount0Min, amount1Min, deadline: BigInt(now + DEADLINE_SECONDS) }],
    }),
    what: "Open a range",
  }
}

export function buildClose(vault: VaultState, now: number): Call {
  const [min0, min1] = closeMinimums(vault.holdings.position!, vault, SLIPPAGE)
  return {
    to: vault.address,
    data: encodeFunctionData({ abi: vaultAbi, functionName: "close", args: [min0, min1, BigInt(now + DEADLINE_SECONDS)] }),
    what: "Close the range",
  }
}

function feesIn(receipt: TransactionReceipt): Amounts {
  const [log] = parseEventLogs({ abi: vaultAbi, eventName: "FeesCollected", logs: receipt.logs })
  return { stock: Number(log?.args.stockAmount ?? 0n) / STOCK_UNIT, usdc: Number(log?.args.usdcAmount ?? 0n) / USDC_UNIT }
}

const firstLine = (error: unknown) => {
  const e = error as { shortMessage?: string; message?: string }
  return (e.shortMessage ?? e.message ?? String(error)).split("\n").slice(0, 2).join(" ")
}

type Deps = { client: PublicClient; contracts: Contracts; sender: Sender; store: Store; keepLock: () => Promise<void> }

/**
 * One visit to one vault: read, decide, check, act, record.
 * Returns the log entry, or null if another run already did this tick or there is nothing in the vault.
 */
export async function visitVault({ client, contracts, sender, store, keepLock }: Deps, vault: VaultState, market: Market, tick: number): Promise<LogEntry | null> {
  const key = vault.address.toLowerCase()
  const { idle, position } = vault.holdings
  if (!position && valueOf(idle, vault.poolPrice) < MIN_POSITION_USD) return null

  const decision = decide({ ...market, position, limits: vault.limits, driftPulledAt: await store.lastDriftPull(key) })
  if (!(await store.claim(key, tick))) return null

  const entry: LogEntry = {
    at: market.now, state: decision.state, action: decision.action, reason: decision.reason, status: "done", txs: [],
    feedPrice: market.feedPrice, feedUpdatedAt: market.feedUpdatedAt, poolPrice: market.poolPrice, range: decision.range,
    before: vault.holdings, after: vault.holdings, collected: { stock: 0, usdc: 0 },
  }

  const send = async (call: Call) => {
    const now = Number((await client.getBlock()).timestamp)
    checkAgentCall(call, vault, sender.address, now)
    // Try it first without sending, so a call that would fail costs nothing and says why.
    await client.call({ account: sender.address, to: call.to, data: call.data })
    await keepLock()
    const receipt = await sendAndWait(client, sender, call)
    entry.txs.push({ what: call.what, hash: receipt.transactionHash })
    vault = await readAt(client, contracts, vault.address, receipt.blockNumber)
    entry.after = vault.holdings
    return receipt
  }

  try {
    const chainNow = Number((await client.getBlock()).timestamp)
    if (position && (decision.action === "close" || decision.action === "move")) {
      entry.collected = feesIn(await send(buildClose(vault, chainNow)))
    }
    if (decision.range && (decision.action === "open" || decision.action === "move")) {
      const call = holds(decision.range, vault.poolPrice) ? buildOpen(vault, decision.range, chainNow) : null
      if (call) await send(call)
      else {
        entry.action = entry.txs.length > 0 ? "close" : "hold"
        entry.range = null
        entry.reason += " The vault holds almost only one of the two tokens, so there was nothing to place."
      }
    }
  } catch (error) {
    entry.status = "failed"
    entry.error = firstLine(error)
  }
  await store.finish(key, tick, entry)
  return entry
}

/** Public RPCs sit behind a load balancer, and the next node may be a block behind. Wait for it. */
async function readAt(client: PublicClient, contracts: Contracts, address: VaultState["address"], blockNumber: bigint) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await readVault(client, contracts, address, blockNumber)
    } catch (error) {
      if (attempt === 5) throw error
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)))
    }
  }
}
