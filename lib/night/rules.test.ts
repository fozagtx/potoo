import { describe, expect, test } from "bun:test"

import { holds, rangeAround } from "./lp"
import { decide, type RuleInput } from "./rules"

const at = (iso: string) => Date.parse(iso) / 1000
const OPEN = at("2026-12-10T17:00:00Z")
const CLOSED_1H = at("2026-12-10T22:00:00Z")
const CLOSED_7H = at("2026-12-11T04:00:00Z")
const PRE_OPEN = at("2026-12-11T14:10:00Z")
const SATURDAY = at("2026-12-12T22:00:00Z")

const base: RuleInput = {
  now: OPEN, feedPrice: 270, poolPrice: 270, effectiveAt: 0, paused: false, position: null, driftPulledAt: null,
  limits: { capUsd: 1000, maxWidth: 2000, maxDriftBps: 150 },
}
const run = (change: Partial<RuleInput>) => decide({ ...base, ...change })
const widthOf = (d: ReturnType<typeof decide>) => d.range!.hi - d.range!.lo
const tight = rangeAround(270, 100)

describe("the five states", () => {
  test.each([
    ["open, nothing placed", {}, "open", "open", 200],
    ["open, already tight", { position: tight }, "open", "hold", 200],
    ["open, feed moved 0.6%", { position: tight, feedPrice: 271.62, poolPrice: 271.62 }, "open", "move", 200],
    ["open, still wide from the night", { position: rangeAround(270, 400) }, "open", "move", 200],
    ["just closed", { now: CLOSED_1H, position: tight }, "closed", "move", 300],
    ["closed 7 hours", { now: CLOSED_7H, position: rangeAround(270, 250) }, "closed", "move", 800],
    ["closed 7 hours, already wide", { now: CLOSED_7H, position: rangeAround(270, 400) }, "closed", "hold", 800],
    ["closed over a weekend", { now: SATURDAY, position: rangeAround(270, 400) }, "closed", "move", 1200],
    ["feed moved on a weeknight", { now: CLOSED_7H, position: rangeAround(264, 400) }, "closed", "move", 800],
    ["before the open", { now: PRE_OPEN, position: rangeAround(270, 400) }, "preopen", "move", 400],
  ] as const)("%s", (_, change, state, action, width) => {
    const d = run(change)
    expect([d.state, d.action, widthOf(d)]).toEqual([state, action, width])
  })

  test("before the open, the range follows the pool, not the feed", () => {
    const d = run({ now: PRE_OPEN, poolPrice: 272.7 })
    expect(d.range).toEqual(rangeAround(272.7, 200))
  })

  test.each([["above", 274.2], ["below", 265.8]] as const)("drift %s the limit pulls out", (word, poolPrice) => {
    const d = run({ now: CLOSED_7H, poolPrice, position: rangeAround(270, 400) })
    expect([d.state, d.action, d.range]).toEqual(["drift", "close", null])
    expect(d.reason).toContain(word)
  })

  test("drift exactly on the limit stays in", () => {
    expect(run({ now: CLOSED_7H, feedPrice: 200, poolPrice: 203, position: rangeAround(200, 400) }).action).toBe("hold")
  })

  test.each([["scheduled split", { effectiveAt: OPEN + 60 }], ["pause", { paused: true }]] as const)("%s pulls out", (_, change) => {
    expect(run({ ...change, position: tight })).toMatchObject({ state: "change", action: "close", range: null })
    expect(run(change)).toMatchObject({ state: "change", action: "hold", range: null })
  })

  test("a multiplier change that has already happened is not pending", () => {
    expect(run({ effectiveAt: OPEN - 60 }).action).toBe("open")
    expect(run({ effectiveAt: OPEN }).action).toBe("open")
    expect(run({ effectiveAt: 0 }).action).toBe("open")
  })
})

describe("order of the rules", () => {
  test("a pending change beats drift", () => {
    expect(run({ effectiveAt: OPEN + 60, poolPrice: 300, position: tight }).state).toBe("change")
  })
  test("drift beats the pre-open", () => {
    expect(run({ now: PRE_OPEN, poolPrice: 300, position: tight }).state).toBe("drift")
  })
})

describe("after a drift pull", () => {
  const driftPulledAt = CLOSED_7H
  test.each([["later that night", CLOSED_7H + 300], ["before the open", PRE_OPEN]] as const)("stays out %s", (_, now) => {
    expect(run({ now, driftPulledAt })).toMatchObject({ state: "drift", action: "hold", range: null })
  })
  test("comes back at the open", () => {
    expect(run({ now: at("2026-12-11T14:30:00Z"), driftPulledAt })).toMatchObject({ state: "open", action: "open" })
  })
  test("a Friday night pull lasts until Monday", () => {
    const pulled = at("2026-12-12T02:00:00Z")
    expect(run({ now: at("2026-12-14T14:29:00Z"), driftPulledAt: pulled }).state).toBe("drift")
    expect(run({ now: at("2026-12-14T14:30:00Z"), driftPulledAt: pulled }).action).toBe("open")
  })
  test("a pull during the day lasts until the next day's open", () => {
    expect(run({ now: OPEN + 600, driftPulledAt: OPEN }).state).toBe("drift")
  })
})

describe("the owner's width", () => {
  const limits = { ...base.limits, maxWidth: 300 }
  test("is never passed", () => {
    for (const now of [OPEN, CLOSED_1H, CLOSED_7H, PRE_OPEN, SATURDAY]) expect(widthOf(run({ now, limits }))).toBeLessThanOrEqual(300)
  })
  test("shrinking it moves a position that is now too wide", () => {
    expect(run({ now: CLOSED_7H, position: rangeAround(270, 400), limits }).action).toBe("move")
  })
  test("if no allowed range reaches the pool, Potoo leaves", () => {
    const narrow = { ...base.limits, maxWidth: 100 }
    expect(run({ now: CLOSED_7H, poolPrice: 273.2, position: rangeAround(270, 50), limits: narrow })).toMatchObject({ action: "close", range: null })
  })
})

test("every chosen range holds the pool price, lines up with the pool, and is repeatable", () => {
  for (const now of [OPEN, CLOSED_1H, CLOSED_7H, PRE_OPEN, SATURDAY]) {
    for (let poolPrice = 266; poolPrice < 274; poolPrice += 0.37) {
      const d = run({ now, poolPrice })
      expect(run({ now, poolPrice })).toEqual(d)
      if (!d.range) continue
      expect(holds(d.range, poolPrice)).toBe(true)
      expect(d.range.lo % 10 === 0 && d.range.hi % 10 === 0).toBe(true)
      expect(run({ now, poolPrice, position: d.range }).action).toBe("hold") // it does not chase its own tail
    }
  }
})
