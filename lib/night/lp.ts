/**
 * Concentrated liquidity maths, in whole tokens and dollars.
 *
 * Ranges are in "dollar ticks": tick 0 is $100 and each tick is 0.01% more dollars per stock. For an 8 decimal
 * stock and 6 decimal USDC that is exactly the pool tick when the stock is token0, and its negative when the
 * stock is token1. So the rules never need to know the pool's token order.
 */
export type Range = { lo: number; hi: number }
export type Amounts = { stock: number; usdc: number }

export const TICK_SPACING = 10
/** Pool liquidity is in raw units: the square root of 8 decimals times 6 decimals. */
export const RAW_LIQUIDITY = 1e7

export const priceAt = (tick: number) => 100 * 1.0001 ** tick
export const tickAt = (price: number) => Math.log(price / 100) / Math.log(1.0001)

export function rangeAround(price: number, half: number): Range {
  const centre = Math.round(tickAt(price) / TICK_SPACING) * TICK_SPACING
  return { lo: centre - half, hi: centre + half }
}

/** Is the price inside, with one tick spacing to spare on each side? */
export function holds(range: Range, price: number) {
  const tick = tickAt(price)
  return tick >= range.lo + TICK_SPACING && tick <= range.hi - TICK_SPACING
}

const bounds = (range: Range, price: number) => {
  const [a, b] = [Math.sqrt(priceAt(range.lo)), Math.sqrt(priceAt(range.hi))]
  return [a, b, Math.min(Math.max(Math.sqrt(price), a), b)] as const
}

/** What a position holds at a price. */
export function amountsAt(liquidity: number, range: Range, price: number): Amounts {
  const [a, b, s] = bounds(range, price)
  return { stock: liquidity * (1 / s - 1 / b), usdc: liquidity * (s - a) }
}

/** The most liquidity these tokens can make. The pool needs both sides in step, so some may be left over. */
export function liquidityFor(tokens: Amounts, range: Range, price: number) {
  const [a, b, s] = bounds(range, price)
  return Math.min(s < b ? tokens.stock / (1 / s - 1 / b) : Infinity, s > a ? tokens.usdc / (s - a) : Infinity)
}

export const valueOf = (tokens: Amounts, price: number) => tokens.usdc + tokens.stock * price
export const add = (a: Amounts, b: Amounts): Amounts => ({ stock: a.stock + b.stock, usdc: a.usdc + b.usdc })
export const minus = (a: Amounts, b: Amounts): Amounts => ({ stock: a.stock - b.stock, usdc: a.usdc - b.usdc })

/** Pool tick bounds for a range, whichever token comes first. */
export const toPoolTicks = (r: Range, stockIsToken0: boolean) =>
  stockIsToken0 ? { tickLower: r.lo, tickUpper: r.hi } : { tickLower: -r.hi, tickUpper: -r.lo }
export const fromPoolTicks = (lower: number, upper: number, stockIsToken0: boolean): Range =>
  stockIsToken0 ? { lo: lower, hi: upper } : { lo: -upper, hi: -lower }

/** Dollars per stock from a pool's sqrtPriceX96. */
export function poolPrice(sqrtPriceX96: bigint, stockIsToken0: boolean) {
  const ratio = (Number(sqrtPriceX96) / 2 ** 96) ** 2
  return stockIsToken0 ? ratio * 100 : 100 / ratio
}

/** The sqrtPriceX96 for a dollar price. */
export function sqrtPriceX96(price: number, stockIsToken0: boolean) {
  const ratio = stockIsToken0 ? price / 100 : 100 / price
  return BigInt(Math.round(Math.sqrt(ratio) * 2 ** 48)) << 48n
}
