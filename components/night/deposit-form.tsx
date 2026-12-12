"use client"

import Link from "next/link"
import { useState } from "react"
import { zeroAddress, type Address } from "viem"
import { useAccount, useReadContracts } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { AmountField, parseAmount } from "@/components/night/amount-field"
import { TxStatus } from "@/components/night/tx-status"
import { Button } from "@/components/ui/button"
import { tokenAbi, vaultAbi } from "@/lib/abi"
import { contracts } from "@/lib/contracts"
import { useTransaction } from "@/lib/use-transaction"

const problemWith = (amount: bigint | null, balance: bigint | undefined) =>
  amount === null ? "Type a number, like 1.5." : balance !== undefined && amount > balance ? "You don't have that much." : null

export function DepositForm({ vault }: { vault: Address }) {
  const { address } = useAccount()
  const [stock, setStock] = useState("")
  const [usdc, setUsdc] = useState("")
  const { state, run, busy } = useTransaction()
  const { stock: stockToken, usdc: usdcToken } = contracts!
  const read = { abi: tokenAbi, functionName: "balanceOf", args: [address ?? zeroAddress], chainId: baseSepolia.id } as const
  const balances = useReadContracts({ contracts: [{ ...read, address: stockToken }, { ...read, address: usdcToken }], allowFailure: false })
  const [stockBalance, usdcBalance] = balances.data ?? []

  const stockAmount = parseAmount(stock, 8)
  const usdcAmount = parseAmount(usdc, 6)
  const problems = [problemWith(stockAmount, stockBalance), problemWith(usdcAmount, usdcBalance)]
  const ready = stockAmount !== null && usdcAmount !== null && !problems.some(Boolean) && stockAmount + usdcAmount > 0n

  return (
    <form
      className="rounded-2xl border border-border bg-card p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (!ready) return
        const approvals = [
          { token: stockToken, symbol: "tGOOGLc", amount: stockAmount },
          { token: usdcToken, symbol: "tUSDC", amount: usdcAmount },
        ].filter((a) => a.amount > 0n)
        void run({ label: "Deposit", spender: vault, approvals, call: () => ({ address: vault, abi: vaultAbi, functionName: "deposit", args: [stockAmount, usdcAmount] }) })
      }}
    >
      <h2 className="text-xl font-semibold tracking-tight">Deposit</h2>
      <p className="mt-1 mb-5 text-[15px] text-muted">The pool needs both tokens, worth about the same. Whatever doesn&apos;t fit waits in your vault.</p>
      <div className="grid gap-4">
        <AmountField label="Test Alphabet" value={stock} onChange={setStock} balance={stockBalance} decimals={8} problem={problems[0]} />
        <AmountField label="Test USDC" value={usdc} onChange={setUsdc} balance={usdcBalance} decimals={6} problem={problems[1]} />
      </div>
      {stockBalance === 0n && usdcBalance === 0n && (
        <p className="mt-4 text-[15px]">You have no test tokens. <Link href="/app/faucet" className="font-medium underline underline-offset-4">Get some</Link></p>
      )}
      {balances.isError && <p className="mt-4 text-[15px] text-red">Your balances can&apos;t be read right now.</p>}
      <Button type="submit" disabled={busy || !ready} className="mt-5">Deposit</Button>
      <TxStatus state={state} done="Deposited. Potoo looks at your vault within five minutes." />
    </form>
  )
}
