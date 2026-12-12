"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import type { Abi, Address, Hash } from "viem"
import { useAccount, usePublicClient, useWriteContract } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { dataSuffix } from "@/lib/attribution"
import { tokenAbi } from "@/lib/abi"
import { txErrorMessage } from "@/lib/tx-error"

type Call = { address: Address; abi: Abi | readonly unknown[]; functionName: string; args?: readonly unknown[] }

export type Approval = { token: Address; symbol: string; amount: bigint }

export type TxState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "signing" | "pending"; label: string; step: number; steps: number }
  | { status: "done"; hash: Hash }
  | { status: "failed"; message: string; hash?: Hash }

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Sends any missing approvals for the exact amounts, then the action. Every write carries the Builder Code. */
export function useTransaction() {
  const [state, setState] = useState<TxState>({ status: "idle" })
  const { address } = useAccount()
  const client = usePublicClient({ chainId: baseSepolia.id })
  const { writeContractAsync } = useWriteContract()
  const queryClient = useQueryClient()

  async function run(action: { label: string; call: () => Call; spender?: Address; approvals?: Approval[] }) {
    if (!address || !client) return
    let hash: Hash | undefined
    try {
      setState({ status: "checking" })
      // Wallets word this error differently, so check it here.
      if ((await client.getBalance({ address })) === 0n) {
        setState({ status: "failed", message: "You need a little test ETH to pay for the transaction." })
        return
      }
      const { spender, approvals = [] } = action
      const missing: Approval[] = []
      for (const approval of approvals) {
        const allowance = await client.readContract({ address: approval.token, abi: tokenAbi, functionName: "allowance", args: [address, spender!] })
        if (allowance < approval.amount) missing.push(approval)
      }
      const steps = [
        ...missing.map((a) => ({
          label: `Allow ${a.symbol}`,
          call: (): Call => ({ address: a.token, abi: tokenAbi, functionName: "approve", args: [spender!, a.amount] }),
        })),
        action,
      ]

      for (const [i, step] of steps.entries()) {
        const progress = { label: step.label, step: i + 1, steps: steps.length }
        hash = undefined
        setState({ status: "signing", ...progress })
        const call = step.call()
        // Catch reverts before the wallet opens. Public nodes can lag behind a fresh approval, so retry after one.
        for (let tries = i > 0 ? 4 : 1; ; tries--) {
          try {
            await client.simulateContract({ ...call, abi: call.abi as Abi, account: address })
            break
          } catch (error) {
            if (tries <= 1) throw error
            await wait(1500)
          }
        }
        hash = await writeContractAsync({ ...call, abi: call.abi as Abi, chainId: baseSepolia.id, dataSuffix })
        setState({ status: "pending", ...progress })
        const receipt = await client.waitForTransactionReceipt({ hash })
        if (receipt.status === "reverted") {
          setState({ status: "failed", message: "The transaction failed on chain. Your tokens were not moved by this step.", hash })
          return
        }
      }
      setState({ status: "done", hash: hash! })
    } catch (error) {
      console.warn(error)
      setState({ status: "failed", message: txErrorMessage(error), hash })
    } finally {
      void queryClient.invalidateQueries()
    }
  }

  return { state, run, busy: state.status === "checking" || state.status === "signing" || state.status === "pending" }
}
