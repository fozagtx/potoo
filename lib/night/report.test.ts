import { describe, expect, test } from "bun:test"

import night from "@/data/night-2026-12-11.json"

import { runDrill, type DrillInput } from "./drill"
import { buildReport, type Holdings, type LogEntry } from "./log"
import { amountsAt, fromPoolTicks, liquidityFor, poolPrice, rangeAround, sqrtPriceX96, tickAt, toPoolTicks, valueOf } from "./lp"
import { averageLiquidity, momentsOf, recordedFees, tradedUsd, type Recording } from "./recorded"
import { evenSplit, runPotoo } from "./simulate"

const recording = night as Recording
const limits = { capUsd: 1000, maxWidth: 800, maxDriftBps: 150 }

describe("liquidity maths", () => {
  const range = rangeAround(270, 200)
  const L = liquidityFor({ stock: 1, usdc: 270 }, range, 270)

  test("a position returns what went in at the same price", () => {
    const back = amountsAt(L, range, 270)
    expect(back.stock).toBeLessThanOrEqual(1 + 1e-9)
    expect(back.usdc).toBeLessThanOrEqual(270 + 1e-6)
    expect(valueOf(back, 270)).toBeGreaterThan(530)
  })
  test("below the range it is all stock, above it all dollars", () => {
    expect(amountsAt(L, range, 200).usdc).toBe(0)
    expect(amountsAt(L, range, 400).stock).toBe(0)
  })
  test("both token orders agree", () => {
    for (const stockIsToken0 of [true, false]) {
      expect(poolPrice(sqrtPriceX96(268.5, stockIsToken0), stockIsToken0)).toBeCloseTo(268.5, 8)
      const t = toPoolTicks(range, stockIsToken0)
      expect(t.tickLower).toBeLessThan(t.tickUpper)
      expect(fromPoolTicks(t.tickLower, t.tickUpper, stockIsToken0)).toEqual(range)
    }
  })
  test("matches the real pool: tick -9932 was $270.0", () => {
    expect(tickAt(poolPrice(48221577728263389316336731344n, false))).toBeCloseTo(9931.5, 0)
  })
})

describe("the report", () => {
  const price = 270
  const idle = (stock: number, usdc: number): Holdings => ({ idle: { stock, usdc }, position: null })
  const entry = (at: number, before: Holdings, after: Holdings, extra: Partial<LogEntry> = {}): LogEntry => ({
    at, state: "closed", action: "hold", reason: "", status: "done", txs: [], feedPrice: price, feedUpdatedAt: 0, poolPrice: price,
    range: null, before, after, collected: { stock: 0, usdc: 0 }, ...extra,
  })

  test("is empty without entries", () => expect(buildReport([])).toBeNull())

  test("a deposit or withdrawal mid-night is not profit or loss", () => {
    const r = buildReport([entry(1, idle(1, 100), idle(1, 100)), entry(2, idle(3, 50), idle(3, 50))])!
    expect(r.netUsd).toBeCloseTo(0, 9)
    expect(r.holdValue).toBeCloseTo(860, 9)
  })

  test("fees and price loss add up to the difference from holding", () => {
    const start = evenSplit(1000, 272)
    const log = runPotoo(momentsOf(recording), limits, start, recordedFees(recording))
    const r = buildReport(log)!
    const last = log[log.length - 1]
    const end = last.after
    const total = valueOf(end.idle, last.poolPrice) + valueOf(amountsAt(end.position!.liquidity, end.position!, last.poolPrice), last.poolPrice) + valueOf(end.position!.fees, last.poolPrice)
    expect(r.endValue).toBeCloseTo(total, 6)
    expect(r.netUsd).toBeCloseTo(total - valueOf(start, last.poolPrice), 6)
    expect(r.feesUsd + r.priceUsd).toBeCloseTo(r.netUsd, 9)
    expect(r.feesUsd).toBeGreaterThan(0)
    // Nobody can earn more than the whole pool paid.
    expect(r.feesUsd).toBeLessThan(tradedUsd(recording) * 0.0005)
  })

  test("the cap holds in the replay", () => {
    const log = runPotoo(momentsOf(recording), { ...limits, capUsd: 300 }, evenSplit(1000, 272), recordedFees(recording))
    for (const e of log) {
      if (e.action === "hold" || !e.after.position) continue
      expect(valueOf(amountsAt(e.after.position.liquidity, e.after.position, e.poolPrice), e.poolPrice)).toBeLessThanOrEqual(300.0001)
    }
  })
})

describe("the recorded night", () => {
  test("covers close to open and nothing was pending", () => {
    expect(recording.close).toBe(Date.parse("2026-12-10T21:00:00Z") / 1000)
    expect(recording.open).toBe(Date.parse("2026-12-11T14:30:00Z") / 1000)
    expect(recording.toBlock).toBeGreaterThan(recording.fromBlock)
    expect(recording.effectiveAtEnd).toBe(0)
  })
})

describe("the gap drill", () => {
  const drill = (gapPercent: number, path: DrillInput["path"]) =>
    runDrill({
      friday: Date.parse("2026-12-12T00:00:00Z") / 1000, price: 270, gapPercent, path, usd: 1000, limits,
      hourlyVolume: tradedUsd(recording) / 17.75, poolLiquidity: averageLiquidity(recording), feeRate: 0.0005,
    })

  test("a slow slide past the limit: Potoo leaves and loses less", () => {
    const d = drill(-8, "slow")
    expect(d.potoo.some((e) => e.state === "drift" && e.action === "close")).toBe(true)
    expect(d.potooReport.netUsd).toBeGreaterThan(d.aloneReport.netUsd)
  })
  test("a quiet weekend: the tight range left alone earns more", () => {
    const d = drill(0, "slow")
    expect(d.potooReport.netUsd).toBeLessThan(d.aloneReport.netUsd)
  })
  test("a sudden gap: no warning, so Potoo cannot dodge it", () => {
    const d = drill(-8, "sudden")
    expect(d.potoo.some((e) => e.state === "drift")).toBe(false)
    expect(d.potooReport.netUsd).toBeLessThan(-25)
  })
})
