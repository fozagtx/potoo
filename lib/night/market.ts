/**
 * US market hours from the published NYSE calendar (nyse.com/trade/hours-calendars, read 11 Dec 2026).
 * Feed age can't tell us this: the feed also moves on weeknights, and a healthy one sits still for hours
 * when the price moves less than 0.5%. It only truly freezes from Friday evening to Sunday evening.
 */
const HOLIDAYS = new Set([
  "2026-01-01", "2026-01-19", "2026-02-16", "2026-04-03", "2026-05-25", "2026-06-19", "2026-07-03", "2026-09-07", "2026-11-26", "2026-12-25",
  "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24",
])
const EARLY_CLOSES = new Set(["2026-11-27", "2026-12-24", "2027-11-26"])

const DAY = 86_400
const newYork = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York", hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
})

/** "2026-12-10 16:00" in New York. */
export const nyTime = (unix: number) => newYork.format(unix * 1000).replace(",", "")
const nyDay = (unix: number) => nyTime(unix).slice(0, 10)

/** Unix time of a New York wall clock time. New York is 4 or 5 hours behind UTC; try both, so daylight saving is right. */
function fromNewYork(day: string, time: string) {
  const asUtc = Date.parse(`${day}T${time}:00Z`) / 1000
  return nyTime(asUtc + 4 * 3600) === `${day} ${time}` ? asUtc + 4 * 3600 : asUtc + 5 * 3600
}

const cache = new Map<string, { open: number; close: number } | null>()

/** Opening and closing time for a New York date, or null when the market stays shut that day. */
export function sessionOn(day: string) {
  const known = cache.get(day)
  if (known !== undefined) return known
  const year = day.slice(0, 4)
  if (year !== "2026" && year !== "2027") throw new Error(`No NYSE calendar for ${day}`)
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay()
  const shut = weekday === 0 || weekday === 6 || HOLIDAYS.has(day)
  const session = shut ? null : { open: fromNewYork(day, "09:30"), close: fromNewYork(day, EARLY_CLOSES.has(day) ? "13:00" : "16:00") }
  cache.set(day, session)
  return session
}

function findSession(from: number, step: 1 | -1, match: (s: { open: number; close: number }) => boolean) {
  for (let i = 0; i < 10; i++) {
    const session = sessionOn(nyDay(from + step * i * DAY))
    if (session && match(session)) return session
  }
  throw new Error("No trading day within ten days")
}

export const nextOpen = (now: number) => findSession(now, 1, (s) => s.open > now).open
export const lastClose = (now: number) => findSession(now, -1, (s) => s.close <= now).close

export const PRE_OPEN_SECONDS = 30 * 60

export type Phase = "open" | "closed" | "preopen"

export function marketPhase(now: number): Phase {
  const today = sessionOn(nyDay(now))
  if (today && now >= today.open && now < today.close) return "open"
  return nextOpen(now) - now <= PRE_OPEN_SECONDS ? "preopen" : "closed"
}

/** The closed stretch a moment belongs to. While the market is open, the one that just ended. */
export function nightOf(now: number) {
  const close = lastClose(now)
  return { close, open: nextOpen(close) }
}
