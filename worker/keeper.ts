import { encodeFunctionData, maxUint256, type Address, type PublicClient } from "viem"

import { feedAbi, poolAbi, routerAbi, tokenAbi } from "../lib/abi"
import type { Contracts } from "../lib/contracts"
import { poolPrice, sqrtPriceX96 } from "../lib/night/lp"
import type { Market } from "./mainnet"
import { checkKeeperCall, type Call } from "./policy"
import { sendAndWait, type Sender } from "./send"

/** Leave the test pool alone until it is this far from the mainnet pool. Test ETH is scarce. */
export const MIRROR_BPS = 15
/** The most one swap may spend, in raw units: 20 stock or 5,000 USDC. */
const MAX_SWAP = { stock: 20n * 10n ** 8n, usdc: 5_000n * 10n ** 6n }
const POOL_FEE = 500

export const gapBps = (a: number, b: number) => Math.abs(a / b - 1) * 10_000

/** Copies Base mainnet's feed, pool price and token state to the test contracts. Returns what it did. */
export async function mirror(client: PublicClient, c: Contracts, sender: Sender, market: Market): Promise<string[]> {
  const did: string[] = []
  const allowed = [
    { to: c.feed, functions: ["function setAnswer(int256,uint256)"] },
    { to: c.stock, functions: ["function mint(address,uint256)", "function approve(address,uint256)", "function scheduleMultiplier(uint256,uint256)", "function setPaused(uint8,bool)"] },
    { to: c.usdc, functions: ["function mint(address,uint256)", "function approve(address,uint256)"] },
    { to: c.swapRouter, functions: ["function exactInputSingle((address,address,uint24,address,uint256,uint256,uint160))"] },
  ]
  const send = async (call: Call) => {
    checkKeeperCall(call, allowed)
    await sendAndWait(client, sender, call)
    did.push(call.what)
  }

  const stock = { address: c.stock, abi: tokenAbi } as const
  const [round, slot0, effectiveAt, newMultiplier, paused, block] = await Promise.all([
    client.readContract({ address: c.feed, abi: feedAbi, functionName: "latestRoundData" }),
    client.readContract({ address: c.pool, abi: poolAbi, functionName: "slot0" }),
    client.readContract({ ...stock, functionName: "effectiveAt" }),
    client.readContract({ ...stock, functionName: "newUIMultiplier" }),
    client.readContract({ ...stock, functionName: "isPaused", args: [0] }),
    client.getBlock(),
  ])

  if (round[1] !== market.answer || Number(round[3]) < market.feedUpdatedAt) {
    const updatedAt = market.feedUpdatedAt < Number(block.timestamp) ? BigInt(market.feedUpdatedAt) : block.timestamp
    await send({ to: c.feed, data: encodeFunctionData({ abi: feedAbi, functionName: "setAnswer", args: [market.answer, updatedAt] }), what: "Copy the feed price" })
  }
  if (Number(effectiveAt) !== market.effectiveAt || newMultiplier !== market.newMultiplier) {
    await send({ to: c.stock, data: encodeFunctionData({ abi: tokenAbi, functionName: "scheduleMultiplier", args: [market.newMultiplier, BigInt(market.effectiveAt)] }), what: "Copy the multiplier" })
  }

  const stockIsToken0 = BigInt(c.stock) < BigInt(c.usdc)
  const current = poolPrice(slot0[0], stockIsToken0)
  if (!paused && gapBps(current, market.poolPrice) > MIRROR_BPS) {
    const side = market.poolPrice > current ? "usdc" : "stock" // buying stock lifts its price
    await fund(client, c[side], c.swapRouter, sender.address, MAX_SWAP[side], send)
    await send({
      to: c.swapRouter,
      data: encodeFunctionData({
        abi: routerAbi,
        functionName: "exactInputSingle",
        args: [{
          tokenIn: c[side], tokenOut: side === "usdc" ? c.stock : c.usdc, fee: POOL_FEE, recipient: sender.address,
          amountIn: MAX_SWAP[side], amountOutMinimum: 0n, sqrtPriceLimitX96: sqrtPriceX96(market.poolPrice, stockIsToken0),
        }],
      }),
      what: "Move the pool to the mainnet price",
    })
  }
  // Last, because a paused token cannot be swapped.
  if (paused !== market.paused) {
    await send({ to: c.stock, data: encodeFunctionData({ abi: tokenAbi, functionName: "setPaused", args: [0, market.paused] }), what: market.paused ? "Copy the pause" : "Lift the pause" })
  }
  return did
}

/** Makes sure the keeper holds enough test tokens for a swap. It mints a big batch, so this is rare. */
async function fund(client: PublicClient, token: Address, spender: Address, keeper: Address, amount: bigint, send: (call: Call) => Promise<void>) {
  const read = { address: token, abi: tokenAbi } as const
  const [balance, allowance] = await Promise.all([
    client.readContract({ ...read, functionName: "balanceOf", args: [keeper] }),
    client.readContract({ ...read, functionName: "allowance", args: [keeper, spender] }),
  ])
  if (balance < amount) await send({ to: token, data: encodeFunctionData({ abi: tokenAbi, functionName: "mint", args: [keeper, amount * 100n] }), what: "Mint test tokens for the keeper" })
  if (allowance < amount) await send({ to: token, data: encodeFunctionData({ abi: tokenAbi, functionName: "approve", args: [spender, maxUint256] }), what: "Let the router use the keeper's test tokens" })
}
