const usdFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
const signed = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", signDisplay: "exceptZero" })
const amount = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 })

export const usd = (n: number) => usdFormat.format(n)
export const usdChange = (n: number) => signed.format(Math.abs(n) < 0.005 ? 0 : n)
export const tokens = (n: number) => amount.format(n)
export const percentOfTicks = (ticks: number) => `${(ticks / 100).toFixed(ticks % 100 === 0 ? 0 : 1)}%`
export const percentOfBps = (bps: number) => `${(bps / 100).toFixed(2)}%`

const zone = "America/New_York"
const clock = new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short", hour: "numeric", minute: "2-digit" })
const date = new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short", month: "short", day: "numeric" })
/** "Fri 4:00 PM", always in New York time. */
export const nyClock = (unix: number) => clock.format(unix * 1000).replace(",", "")
export const nyDate = (unix: number) => date.format(unix * 1000)

export function ago(seconds: number) {
  if (seconds < 90) return "just now"
  if (seconds < 5400) return `${Math.round(seconds / 60)} min ago`
  if (seconds < 172_800) return `${Math.round(seconds / 3600)} h ago`
  return `${Math.round(seconds / 86_400)} days ago`
}
