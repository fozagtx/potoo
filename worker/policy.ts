import { decodeFunctionData, toFunctionSelector, type Address, type Hex } from "viem"

import { vaultAbi } from "../lib/abi"
import { STOCK_UNIT, USDC_UNIT, type VaultState } from "../lib/night/vault"

export type Call = { to: Address; data: Hex; what: string }
export class PolicyError extends Error {}

const refuse = (why: string): never => {
  throw new PolicyError(`Policy check refused: ${why}`)
}

const MAX_DEADLINE_SECONDS = 10 * 60

/**
 * The last look before the agent signs. It reads the raw call again instead of trusting the code that built it.
 * The vault enforces the same limits onchain; this stops a bad call from being sent at all.
 */
export function checkAgentCall(call: Call, vault: VaultState, agent: Address, now: number) {
  if (call.to.toLowerCase() !== vault.address.toLowerCase()) refuse("the call is not to this vault")
  if (vault.agent.toLowerCase() !== agent.toLowerCase()) refuse("the owner has not chosen this agent")
  const decoded = (() => {
    try {
      return decodeFunctionData({ abi: vaultAbi, data: call.data })
    } catch {
      return refuse("unknown function")
    }
  })()
  const checkDeadline = (deadline: bigint) => {
    if (Number(deadline) < now || Number(deadline) > now + MAX_DEADLINE_SECONDS) refuse("the deadline is out of bounds")
  }
  switch (decoded.functionName) {
    case "collect":
      return
    case "close": {
      const [min0, min1, deadline] = decoded.args
      if (min0 === 0n && min1 === 0n) refuse("no slippage minimum")
      return checkDeadline(deadline)
    }
    case "open": {
      const [p] = decoded.args
      const { limits, stockIsToken0 } = vault
      if (p.tickUpper <= p.tickLower || p.tickUpper - p.tickLower > limits.maxWidth) refuse("the range is wider than the owner allows")
      if (p.amount0Min === 0n && p.amount1Min === 0n) refuse("no slippage minimum")
      const [stock, usdc] = stockIsToken0 ? [p.amount0Desired, p.amount1Desired] : [p.amount1Desired, p.amount0Desired]
      const value = Number(usdc) / USDC_UNIT + (Number(stock) / STOCK_UNIT) * vault.feedPrice
      if (value > limits.capUsd) refuse("the amount is over the owner's cap")
      if (Math.abs(vault.poolPrice / vault.feedPrice - 1) * 10_000 > limits.maxDriftBps) refuse("the pool is too far from the feed")
      return checkDeadline(p.deadline)
    }
    default:
      refuse(`the agent may not call ${decoded.functionName}`)
  }
}

/** The keeper may only call these functions on these test contracts. */
export function checkKeeperCall(call: Call, allowed: { to: Address; functions: string[] }[]) {
  const rule = allowed.find((a) => a.to.toLowerCase() === call.to.toLowerCase())
  if (!rule) return refuse(`the keeper may not call ${call.to}`)
  if (!rule.functions.some((f) => toFunctionSelector(f) === call.data.slice(0, 10))) refuse("the keeper may not call this function")
}
