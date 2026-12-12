import { describe, expect, test } from "bun:test"

import { lastClose, marketPhase, nextOpen, nightOf, nyTime } from "./market"

const at = (iso: string) => Date.parse(iso) / 1000

describe("market phase", () => {
  test.each([
    ["Thursday midday", "2026-12-10T17:00:00Z", "open"],
    ["the opening second", "2026-12-10T14:30:00Z", "open"],
    ["a second before the open", "2026-12-10T14:29:59Z", "preopen"],
    ["30 minutes before the open", "2026-12-10T14:00:00Z", "preopen"],
    ["31 minutes before the open", "2026-12-10T13:59:00Z", "closed"],
    ["the closing second", "2026-12-10T21:00:00Z", "closed"],
    ["the last open second", "2026-12-10T20:59:59Z", "open"],
    ["Saturday midday", "2026-12-12T17:00:00Z", "closed"],
    ["Sunday at the usual pre-open time", "2026-12-13T14:10:00Z", "closed"],
    ["Christmas Day", "2026-12-25T17:00:00Z", "closed"],
    ["Christmas Day at the usual pre-open time", "2026-12-25T14:10:00Z", "closed"],
    ["Christmas Eve before the early close", "2026-12-24T17:59:00Z", "open"],
    ["Christmas Eve after the early close", "2026-12-24T18:00:00Z", "closed"],
    ["the day after Thanksgiving, after 1pm", "2026-11-27T18:30:00Z", "closed"],
    ["Juneteenth 2027, observed on the Friday", "2027-06-18T15:00:00Z", "closed"],
    ["13:30 UTC in summer time", "2026-07-07T13:30:00Z", "open"],
    ["13:30 UTC in winter time", "2026-12-08T13:30:00Z", "closed"],
    ["Friday before clocks go forward", "2026-03-06T14:29:00Z", "preopen"],
    ["Monday after clocks go forward", "2026-03-09T13:30:00Z", "open"],
    ["Friday before clocks go back", "2026-10-30T13:30:00Z", "open"],
    ["Monday after clocks go back, too early", "2026-11-02T13:30:00Z", "closed"],
    ["Monday after clocks go back", "2026-11-02T14:30:00Z", "open"],
  ])("%s", (_, iso, phase) => expect(marketPhase(at(iso))).toBe(phase as never))
})

test("a weekend night runs from Friday's close to Monday's open", () => {
  const night = nightOf(at("2026-12-13T03:00:00Z"))
  expect(night).toEqual({ close: at("2026-12-11T21:00:00Z"), open: at("2026-12-14T14:30:00Z") })
})

test("Christmas 2026 is skipped, with the early close before it", () => {
  expect(lastClose(at("2026-12-26T12:00:00Z"))).toBe(at("2026-12-24T18:00:00Z"))
  expect(nextOpen(at("2026-12-24T19:00:00Z"))).toBe(at("2026-12-28T14:30:00Z"))
})

test("the clock change weekend is an hour shorter", () => {
  const { close, open } = nightOf(at("2026-03-08T12:00:00Z"))
  expect((open - close) / 3600).toBe(64.5)
})

test("a year without a calendar fails instead of guessing", () => {
  expect(() => marketPhase(at("2028-01-03T15:00:00Z"))).toThrow("No NYSE calendar")
})

test("New York time is readable", () => expect(nyTime(at("2026-12-10T21:00:00Z"))).toBe("2026-12-10 16:00"))
