import { STOCKS } from "../stocks"

/** The one stock Potoo looks after. Decisions read these Base mainnet contracts. */
export const MAINNET = STOCKS.find((s) => s.symbol === "GOOGLc")!
