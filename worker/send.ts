import { concat, createWalletClient, http, nonceManager, type Address, type Chain, type Hex, type PublicClient, type TransactionReceipt } from "viem"
import { privateKeyToAccount } from "viem/accounts"
import { base } from "viem/chains"

import { dataSuffix } from "../lib/attribution"
import type { Call } from "./policy"

/** Sends one checked call and returns its hash. Every sender adds the Builder Code suffix. */
export type Sender = { name: string; address: Address; chainId: number; send(call: Call): Promise<Hex> }

const withSuffix = (data: Hex) => (dataSuffix ? concat([data, dataSuffix]) : data)

/** Signs with a local key. Used on Base Sepolia. */
export function localSender(privateKey: Hex, chain: Chain, rpcUrl: string): Sender {
  const account = privateKeyToAccount(privateKey, { nonceManager })
  const wallet = createWalletClient({ account, chain, transport: http(rpcUrl) })
  return {
    name: "local key",
    address: account.address,
    chainId: chain.id,
    send: (call) => wallet.sendTransaction({ to: call.to, data: withSuffix(call.data) }),
  }
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>

/**
 * Sends through Bankr's wallet API (docs.bankr.bot/docs/wallet-api/submit). Written for Base mainnet and tested
 * against mocked replies only: Bankr does not support Base Sepolia, where Potoo runs today.
 */
export function bankrSender(options: { apiKey: string; address: Address; chainId: number; fetch?: Fetch }): Sender {
  if (options.chainId !== base.id) throw new Error(`The Bankr sender only works on Base mainnet, not chain ${options.chainId}`)
  const request = options.fetch ?? fetch
  return {
    name: "Bankr",
    address: options.address,
    chainId: options.chainId,
    async send(call) {
      const response = await request("https://api.bankr.bot/wallet/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-Key": options.apiKey },
        body: JSON.stringify({
          transaction: { to: call.to, chainId: options.chainId, value: "0", data: withSuffix(call.data) },
          description: call.what,
          waitForConfirmation: true,
        }),
      })
      const body = (await response.json().catch(() => ({}))) as { success?: boolean; transactionHash?: Hex; error?: string; status?: string }
      if (response.ok && body.success && body.transactionHash) return body.transactionHash
      // A reverted transaction is already onchain, so it must not be sent again blindly.
      if (body.transactionHash) throw new Error(`Bankr sent ${body.transactionHash} but it ${body.status ?? "failed"}`)
      throw new Error(`Bankr refused the transaction (${response.status}): ${body.error ?? "no reason given"}`)
    },
  }
}

/** Sends, waits, and fails loudly if the transaction reverted. */
export async function sendAndWait(client: PublicClient, sender: Sender, call: Call): Promise<TransactionReceipt> {
  const hash = await sender.send(call)
  const receipt = await client.waitForTransactionReceipt({ hash, timeout: 60_000 })
  if (receipt.status !== "success") throw new Error(`${call.what} reverted: ${hash}`)
  return receipt
}
