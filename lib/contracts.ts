import type { Address } from "viem"

import deployment from "@/deployments/84532.json"

export type Contracts = {
  startBlock: number
  factory: Address
  implementation: Address
  stock: Address
  usdc: Address
  feed: Address
  pool: Address
  positionManager: Address
  swapRouter: Address
  keeper: Address
  agent: Address
}

/** Base Sepolia addresses, written by contracts/script/Deploy.s.sol. Undefined until Potoo is deployed. */
export const contracts = ("factory" in deployment ? deployment : undefined) as Contracts | undefined

export const explorer = "https://sepolia.basescan.org"
