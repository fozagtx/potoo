/**
 * Walks one vault through its whole life on a LOCAL fork of Base Sepolia, with the real worker code.
 * Start scripts/rehearse.sh, deploy with DEPLOYMENT_FILE=../deployments/local.json, then run this.
 * The first price is the live mainnet one. The later prices are forced, to make each rule fire.
 */
import { rmSync } from "node:fs"

import { createPublicClient, createTestClient, createWalletClient, http, parseEther, type Hex, type PublicClient } from "viem"
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts"
import { baseSepolia } from "viem/chains"

import { factoryAbi, tokenAbi, vaultAbi } from "../lib/abi"
import type { Contracts } from "../lib/contracts"
import { fileStore } from "../lib/db/store"
import { buildReport } from "../lib/night/log"
import { nextOpen } from "../lib/night/market"
import { readVault } from "../lib/night/vault"
import { readMainnet, type Market } from "../worker/mainnet"
import { runOnce } from "../worker/run"
import { localSender } from "../worker/send"

const rpcUrl = "http://127.0.0.1:8547" // fixed on purpose: this must never reach a real network
const transport = http(rpcUrl)
const client = createPublicClient({ chain: baseSepolia, transport }) as PublicClient
const test = createTestClient({ chain: baseSepolia, mode: "anvil", transport })
const contracts = (await Bun.file("deployments/local.json").json()) as Contracts
const file = ".data/rehearsal.json"
rmSync(file, { force: true })
const store = fileStore(file)
const keeper = localSender(process.env.KEEPER_PRIVATE_KEY as Hex, baseSepolia, rpcUrl)
const agent = localSender(process.env.AGENT_PRIVATE_KEY as Hex, baseSepolia, rpcUrl)

const owner = privateKeyToAccount(generatePrivateKey())
const wallet = createWalletClient({ account: owner, chain: baseSepolia, transport })
for (const address of [owner.address, keeper.address, agent.address]) await test.setBalance({ address, value: parseEther("1") })

function expect(what: string, ok: boolean) {
  console.log(ok ? "  ok  " : "  FAIL", what)
  if (!ok) process.exitCode = 1
}
const sent = async (hash: Hex) => {
  const receipt = await client.waitForTransactionReceipt({ hash })
  if (receipt.status !== "success") throw new Error(`reverted: ${hash}`)
  return receipt
}
const balance = (token: Hex, who: Hex) => client.readContract({ address: token, abi: tokenAbi, functionName: "balanceOf", args: [who] })

const gas: Record<string, number[]> = { keeper: [], agent: [] }
let block = await client.getBlockNumber()
async function run(label: string, market: Market) {
  const result = await runOnce({ client, contracts, store, keeper, agent }, market)
  const visit = result.visits.find((v) => v.entry)?.entry
  const spent = { keeper: 0, agent: 0 }
  const last = await client.getBlockNumber()
  for (; block < last; block++) {
    const { transactions } = await client.getBlock({ blockNumber: block + 1n, includeTransactions: true })
    for (const tx of transactions) {
      const who = tx.from === keeper.address.toLowerCase() ? "keeper" : tx.from === agent.address.toLowerCase() ? "agent" : null
      if (who) spent[who] += Number((await client.getTransactionReceipt({ hash: tx.hash })).gasUsed)
    }
  }
  if (spent.keeper) gas.keeper.push(spent.keeper)
  if (spent.agent) gas.agent.push(spent.agent)
  console.log(`\n${label}\n   mirrored: ${result.mirrored.join(", ") || "nothing"}\n   agent: ${visit ? `${visit.state} / ${visit.action} / ${visit.status} ${visit.error ?? ""} - ${visit.reason}` : "no visit"}\n   gas: keeper ${spent.keeper}, agent ${spent.agent} ${result.errors.join(" ")}`)
  return { ...result, visit }
}

console.log("Owner sets up")
const limits = { capUsdc: 1_500_000_000n, maxWidth: 800, maxDriftBps: 150 }
for (const token of [contracts.stock, contracts.usdc]) await sent(await wallet.writeContract({ address: token, abi: tokenAbi, functionName: "claim" }))
const created = await sent(await wallet.writeContract({ address: contracts.factory, abi: factoryAbi, functionName: "createVault", args: [agent.address, limits] }))
const vault = await client.readContract({ address: contracts.factory, abi: factoryAbi, functionName: "vaultOf", args: [owner.address] })
const [stockStart, usdcStart] = [await balance(contracts.stock, owner.address), await balance(contracts.usdc, owner.address)]
for (const token of [contracts.stock, contracts.usdc]) await sent(await wallet.writeContract({ address: token, abi: tokenAbi, functionName: "approve", args: [vault, 2n ** 255n] }))
const deposited = await sent(await wallet.writeContract({ address: vault, abi: vaultAbi, functionName: "deposit", args: [stockStart, usdcStart] }))
console.log("  vault", vault, "create gas", created.gasUsed, "deposit gas", deposited.gasUsed)

const live = await readMainnet()
// Later steps step forward in time from the live price, so each one is its own tick.
const at = (now: number, change: Partial<Market> = {}): Market => ({ ...live, ...change, now })
const position = async () => (await readVault(client, contracts, vault)).holdings.position

const first = await run("1. Live mainnet prices", live)
expect("agent opened a range", first.visit?.action === "open" && first.visit.status === "done" && (await position()) !== null)

const again = await run("2. The same tick again", live)
expect("nothing was sent twice", again.visit === undefined)

block = await client.getBlockNumber()
const both = await Promise.all([1, 2].map(() => runOnce({ client, contracts, store, keeper, agent }, at(live.now + 300))))
expect("two runs at once: one works, one steps aside", both.filter((r) => r.skipped).length === 1)

const drift = await run("3. FORCED: the pool runs 3% away from the feed", at(live.now + 600, { poolPrice: live.feedPrice * 1.03 }))
expect("agent pulled out because of drift", drift.visit?.state === "drift" && drift.visit.action === "close" && drift.visit.status === "done")
expect("no position is left", (await position()) === null)

const calm = await run("4. FORCED: the pool comes back", at(live.now + 900))
expect("agent stays out until the next open", calm.visit?.state === "drift" && calm.visit.action === "hold")

const opened = await run("5. FORCED: the next market open", at(nextOpen(live.now) + 60))
expect("agent opened a tight range", opened.visit?.state === "open" && opened.visit.action === "open" && opened.visit.status === "done")

const pending = await run("6. FORCED: a split is announced", at(nextOpen(live.now) + 360, { effectiveAt: nextOpen(live.now) + 86_400 }))
expect("agent pulled out before the split", pending.visit?.state === "change" && pending.visit.action === "close" && pending.visit.status === "done")

await run("7. FORCED: the split notice is withdrawn", at(nextOpen(live.now) + 660))
expect("agent is back in", (await position()) !== null)

console.log("\n8. The owner removes the agent and leaves")
await sent(await wallet.writeContract({ address: vault, abi: vaultAbi, functionName: "setAgent", args: ["0x0000000000000000000000000000000000000000"] }))
const deadline = (await client.getBlock()).timestamp + 300n
const left = await sent(await wallet.writeContract({ address: vault, abi: vaultAbi, functionName: "exit", args: [0n, 0n, deadline] }))
const [stockEnd, usdcEnd] = [await balance(contracts.stock, owner.address), await balance(contracts.usdc, owner.address)]
console.log(`   stock ${Number(stockStart) / 1e8} -> ${Number(stockEnd) / 1e8}, USDC ${Number(usdcStart) / 1e6} -> ${Number(usdcEnd) / 1e6}, exit gas ${left.gasUsed}`)
expect("the vault is empty", (await balance(contracts.stock, vault)) === 0n && (await balance(contracts.usdc, vault)) === 0n)
expect("the agent never held any tokens", (await balance(contracts.stock, agent.address)) === 0n && (await balance(contracts.usdc, agent.address)) === 0n)
const after = await run("9. The worker runs again", at(nextOpen(live.now) + 960))
expect("agent leaves the vault alone", after.visit === undefined)

const entries = await store.entries(vault.toLowerCase(), 0, 2 ** 40)
const report = buildReport(entries)!
console.log("\nReport from the log:", { checks: report.checks, moves: report.moves.length, failed: report.failed, feesUsd: report.feesUsd.toFixed(4), priceUsd: report.priceUsd.toFixed(4), netUsd: report.netUsd.toFixed(4) })
console.log("Gas per run that sent something:", gas)
