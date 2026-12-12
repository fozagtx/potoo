import { createPublicClient, http, type Hex, type PublicClient } from "viem"
import { baseSepolia } from "viem/chains"

import type { Contracts } from "../lib/contracts"
import { getStore } from "../lib/db/store"
import { localSender } from "./send"

function need(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set`)
  return value
}

/** Everything one run needs, from the environment. Used by the command line worker and by the live site. */
export async function agentDeps(contracts: Contracts) {
  const rpcUrl = need("BASE_SEPOLIA_RPC_URL")
  const client = createPublicClient({ chain: baseSepolia, transport: http(rpcUrl, { retryCount: 5, retryDelay: 500 }) }) as PublicClient
  if ((await client.getChainId()) !== baseSepolia.id) throw new Error("BASE_SEPOLIA_RPC_URL is not Base Sepolia")
  return {
    client, contracts, store: getStore(),
    keeper: localSender(need("KEEPER_PRIVATE_KEY") as Hex, baseSepolia, rpcUrl),
    agent: localSender(need("AGENT_PRIVATE_KEY") as Hex, baseSepolia, rpcUrl),
  }
}
