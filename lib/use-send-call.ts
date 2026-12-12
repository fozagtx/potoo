"use client"

import { useSendTransaction, useWallets } from "@privy-io/react-auth"
import { concat, encodeFunctionData, type Abi, type Address, type Hash, type Hex } from "viem"
import { useAccount, useWriteContract } from "wagmi"
import { baseSepolia } from "wagmi/chains"

export type Call = { address: Address; abi: Abi | readonly unknown[]; functionName: string; args?: readonly unknown[] }

/** On when gas sponsorship for Base Sepolia is switched on in the Privy dashboard. */
const SPONSORED = process.env.NEXT_PUBLIC_PRIVY_SPONSOR_GAS === "true"

/** Sends from whichever wallet is connected. Privy can only pay the fee for wallets it made itself. */
export function useSendCall(dataSuffix: Hex | undefined) {
  const { address } = useAccount()
  const { wallets } = useWallets()
  const { sendTransaction } = useSendTransaction()
  const { writeContractAsync } = useWriteContract()
  const madeByPrivy = wallets.some((w) => w.walletClientType === "privy" && w.address.toLowerCase() === address?.toLowerCase())
  const freeGas = madeByPrivy && SPONSORED

  async function send(call: Call): Promise<Hash> {
    if (!freeGas) return writeContractAsync({ ...call, abi: call.abi as Abi, chainId: baseSepolia.id, dataSuffix })
    const data = encodeFunctionData({ abi: call.abi as Abi, functionName: call.functionName, args: call.args })
    const { hash } = await sendTransaction(
      { to: call.address, data: dataSuffix ? concat([data, dataSuffix]) : data, chainId: baseSepolia.id },
      { sponsor: true, address },
    )
    return hash
  }
  return { send, freeGas }
}
