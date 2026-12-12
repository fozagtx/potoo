import { afterAll, describe, expect, test } from "bun:test"
import { rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { decodeFunctionData, encodeFunctionData, type Address, type Hex } from "viem"

import { tokenAbi, vaultAbi } from "../lib/abi"
import { fileStore, postgresStore, type Store } from "../lib/db/store"
import { buildReport, type LogEntry } from "../lib/night/log"
import { rangeAround } from "../lib/night/lp"
import type { VaultState } from "../lib/night/vault"
import { buildClose, buildOpen } from "./agent"
import { writeReport } from "./explain"
import { checkAgentCall, checkKeeperCall, type Call } from "./policy"
import { bankrSender } from "./send"

const VAULT: Address = "0x1111111111111111111111111111111111111111"
const AGENT: Address = "0x2222222222222222222222222222222222222222"
const NOW = 1_797_000_000
const deadline = BigInt(NOW + 300)

const vault: VaultState = {
  address: VAULT, owner: "0x3333333333333333333333333333333333333333", agent: AGENT, stockIsToken0: false,
  limits: { capUsd: 1000, maxWidth: 800, maxDriftBps: 150 }, poolPrice: 270, feedPrice: 270,
  holdings: { idle: { stock: 4, usdc: 1000 }, position: null },
}
const placed: VaultState = { ...vault, holdings: { idle: { stock: 0, usdc: 0 }, position: { ...rangeAround(270, 200), id: "1", liquidity: 1000, fees: { stock: 0, usdc: 0 } } } }
const check = (call: Call, v = vault) => () => checkAgentCall(call, v, AGENT, NOW)
const open = (change: object = {}): Call => {
  const call = buildOpen(vault, rangeAround(270, 200), NOW)!
  const { args } = decodeFunctionData({ abi: vaultAbi, data: call.data })
  return { ...call, data: encodeFunctionData({ abi: vaultAbi, functionName: "open", args: [{ ...(args![0] as object), ...change } as never] }) }
}

describe("policy check", () => {
  test("lets the calls the agent builds through, in both token orders", () => {
    for (const stockIsToken0 of [true, false]) {
      const call = buildOpen({ ...vault, stockIsToken0 }, rangeAround(270, 400), NOW)!
      expect(check(call, { ...vault, stockIsToken0 })).not.toThrow()
      expect(check(buildClose({ ...placed, stockIsToken0 }, NOW), { ...placed, stockIsToken0 })).not.toThrow()
    }
  })

  test.each([
    ["a different contract", { ...open(), to: AGENT }, "not to this vault"],
    ["withdraw", { to: VAULT, what: "", data: encodeFunctionData({ abi: vaultAbi, functionName: "withdraw", args: [AGENT, 1n] }) }, "may not call withdraw"],
    ["exit", { to: VAULT, what: "", data: encodeFunctionData({ abi: vaultAbi, functionName: "exit", args: [1n, 1n, deadline] }) }, "may not call exit"],
    ["setAgent", { to: VAULT, what: "", data: encodeFunctionData({ abi: vaultAbi, functionName: "setAgent", args: [AGENT] }) }, "may not call setAgent"],
    ["a token transfer", { to: VAULT, what: "", data: "0xa9059cbb" as Hex }, "unknown function"],
    ["a range that is too wide", open({ tickLower: -20_000 }), "wider than"],
    ["too much money", open({ amount0Desired: 1_001_000_000n, amount1Desired: 0n }), "over the owner's cap"],
    ["no minimums on open", open({ amount0Min: 0n, amount1Min: 0n }), "no slippage minimum"],
    ["a far deadline", open({ deadline: BigInt(NOW + 3600) }), "deadline"],
    ["a past deadline", open({ deadline: BigInt(NOW - 1) }), "deadline"],
    ["no minimums on close", { to: VAULT, what: "", data: encodeFunctionData({ abi: vaultAbi, functionName: "close", args: [0n, 0n, deadline] }) }, "no slippage minimum"],
  ] as [string, Call, string][])("refuses %s", (_, call, why) => expect(check(call)).toThrow(why))

  test("refuses when the owner switched the agent off, or the pool is far from the feed", () => {
    expect(check(open(), { ...vault, agent: VAULT })).toThrow("has not chosen this agent")
    expect(check(open(), { ...vault, poolPrice: 280 })).toThrow("too far from the feed")
  })

  test("keeps the keeper on its own contracts and functions", () => {
    const allowed = [{ to: VAULT, functions: ["function mint(address,uint256)"] }]
    const data = (functionName: "mint" | "approve") => encodeFunctionData({ abi: tokenAbi, functionName, args: [AGENT, 1n] })
    expect(() => checkKeeperCall({ to: VAULT, data: data("mint"), what: "" }, allowed)).not.toThrow()
    expect(() => checkKeeperCall({ to: VAULT, data: data("approve"), what: "" }, allowed)).toThrow("this function")
    expect(() => checkKeeperCall({ to: AGENT, data: data("mint"), what: "" }, allowed)).toThrow("may not call 0x2222")
  })
})

describe("opening", () => {
  test("stays under the cap", () => {
    const { args } = decodeFunctionData({ abi: vaultAbi, data: buildOpen({ ...vault, limits: { ...vault.limits, capUsd: 100 } }, rangeAround(270, 200), NOW)!.data })
    const p = args![0] as { amount0Desired: bigint; amount1Desired: bigint }
    expect(Number(p.amount0Desired) / 1e6 + (Number(p.amount1Desired) / 1e8) * 270).toBeLessThanOrEqual(99.01)
  })
  test("does nothing when only one token is left", () => {
    expect(buildOpen({ ...vault, holdings: { idle: { stock: 4, usdc: 0 }, position: null } }, rangeAround(270, 200), NOW)).toBeNull()
  })
})

describe("Bankr sender (mocked replies, never run live)", () => {
  const call: Call = { to: VAULT, data: "0x1234", what: "Open a range" }
  const sender = (status: number, body: object, seen: { url?: string; init?: RequestInit } = {}) =>
    bankrSender({ apiKey: "test-key", address: AGENT, chainId: 8453, fetch: async (url, init) => (Object.assign(seen, { url, init }), Response.json(body, { status })) })

  test.each([84532, 1])("refuses chain %d", (chainId) => {
    expect(() => bankrSender({ apiKey: "k", address: AGENT, chainId })).toThrow("only works on Base mainnet")
  })
  test("sends the exact call with no value", async () => {
    const seen: { url?: string; init?: RequestInit } = {}
    expect(await sender(200, { success: true, transactionHash: "0xabc", status: "success" }, seen).send(call)).toBe("0xabc")
    expect(seen.url).toBe("https://api.bankr.bot/wallet/submit")
    expect((seen.init!.headers as Record<string, string>)["X-API-Key"]).toBe("test-key")
    const body = JSON.parse(String(seen.init!.body))
    expect(body.transaction).toEqual({ to: VAULT, chainId: 8453, value: "0", data: "0x1234" })
    expect(body.waitForConfirmation).toBe(true)
  })
  test("a revert keeps its hash, so nobody sends it again blindly", () => {
    expect(sender(400, { success: false, status: "reverted", transactionHash: "0xdead" }).send(call)).rejects.toThrow("0xdead but it reverted")
  })
  test("a refusal gives the reason", () => {
    expect(sender(403, { error: "Arbitrary contract calls disabled" }).send(call)).rejects.toThrow("Arbitrary contract calls disabled")
  })
})

describe("report text", () => {
  const entry: LogEntry = {
    at: NOW, state: "drift", action: "close", reason: "The pool is 2.00% above the feed.", status: "done", txs: [], feedPrice: 270, feedUpdatedAt: 0, poolPrice: 275,
    range: null, before: vault.holdings, after: vault.holdings, collected: { stock: 0, usdc: 0 },
  }
  const report = buildReport([entry])!
  const reply = (text: string, status = 200) => async () => Response.json({ content: [{ type: "text", text }] }, { status })
  const good = JSON.stringify({ summary: "Potoo stepped aside.", moves: ["The pool ran ahead, so Potoo left."] })

  test("uses templates without a key", async () => expect((await writeReport(report, {})).writtenBy).toBe("template"))
  test("prefers OpenServ, then Bankr, then Anthropic", async () => {
    const urls: string[] = []
    const spy = async (url: string) => (urls.push(url), Response.json({ content: [{ type: "text", text: good }] }))
    expect((await writeReport(report, { SERV_API_KEY: "s", BANKR_API_KEY: "a" }, spy)).writtenBy).toBe("OpenServ SERV Reasoning API")
    expect((await writeReport(report, { BANKR_API_KEY: "a", ANTHROPIC_API_KEY: "b" }, spy)).writtenBy).toBe("Bankr LLM Gateway")
    expect((await writeReport(report, { ANTHROPIC_API_KEY: "b" }, spy)).moves).toEqual([{ at: NOW, text: "The pool ran ahead, so Potoo left." }])
    expect(urls).toEqual(["https://inference-api.openserv.ai/v1/messages", "https://llm.bankr.bot/v1/messages", "https://api.anthropic.com/v1/messages"])
  })
  test("asks once more after a bad answer", async () => {
    let calls = 0
    const flaky = async () => (++calls === 1 ? Response.json({ content: [{ type: "thinking" }], stop_reason: "max_tokens" }) : reply(good)())
    expect((await writeReport(report, { SERV_API_KEY: "s" }, flaky)).summary).toBe("Potoo stepped aside.")
    expect(calls).toBe(2)
  })
  test.each([
    ["a number", reply(JSON.stringify({ summary: "You made $12.", moves: ["ok"] }))],
    ["a missing move", reply(JSON.stringify({ summary: "Fine.", moves: [] }))],
    ["nonsense", reply("sorry, no")],
    ["an error", reply("", 500)],
  ])("falls back to templates on %s", async (_, request) => {
    expect((await writeReport(report, { ANTHROPIC_API_KEY: "b" }, request)).writtenBy).toBe("template")
  })
})

const file = join(tmpdir(), `potoo-store-${process.pid}.json`)
afterAll(() => rmSync(file, { force: true }))
const stores: [string, Store][] = [["file", fileStore(file)]]
if (process.env.TEST_DATABASE_URL) stores.push(["postgres", postgresStore(process.env.TEST_DATABASE_URL)])

describe.each(stores)("%s store", (_, store) => {
  const v = `0xvault${process.pid}${Date.now()}`
  const entry = (at: number, change: Partial<LogEntry> = {}) => ({ at, state: "closed", action: "hold", status: "done", ...change }) as LogEntry

  test("gives a tick to one caller only", async () => {
    const won = await Promise.all(Array.from({ length: 10 }, () => store.claim(v, 300)))
    expect(won.filter(Boolean)).toHaveLength(1)
  })
  test("reads back entries in order and skips unfinished ticks", async () => {
    await store.claim(v, 900)
    await store.finish(v, 900, entry(900, { state: "drift", action: "close" }))
    await store.claim(v, 600)
    await store.finish(v, 600, entry(600))
    await store.claim(v, 1200)
    await store.finish(v, 1200, entry(1200, { state: "drift", action: "close", status: "failed" }))
    expect((await store.entries(v, 0, 2000)).map((e) => e.at)).toEqual([600, 900, 1200])
    expect((await store.entries(v, 700, 1000)).map((e) => e.at)).toEqual([900])
    expect((await store.latest(v))?.at).toBe(1200)
    expect(await store.lastDriftPull(v)).toBe(900) // the failed one does not count
    expect(await store.lastDriftPull("nobody")).toBeNull()
  })
  test("has one lock holder at a time, who can renew", async () => {
    const name = `lock${v}`
    const won = await Promise.all(["a", "b", "c"].map(async (who) => ((await store.lock(name, who, 60)) ? who : null)))
    const holder = won.find(Boolean)!
    expect(won.filter(Boolean)).toHaveLength(1)
    expect(await store.lock(name, holder, 60)).toBe(true)
    await store.unlock(name, "stranger")
    expect(await store.lock(name, "stranger", 60)).toBe(false)
    await store.unlock(name, holder)
    expect(await store.lock(name, "stranger", -1)).toBe(true)
    expect(await store.lock(name, "next", 60)).toBe(true) // the last one had expired
  })
  test("keeps the first report and the latest heartbeat", async () => {
    const text = { summary: "first", moves: [], writtenBy: "template" }
    await store.saveReport(v, 1, text)
    await store.saveReport(v, 1, { ...text, summary: "second" })
    expect((await store.report(v, 1))?.summary).toBe("first")
    await store.beat("ok")
    expect((await store.lastBeat())?.note).toBe("ok")
  })
})
