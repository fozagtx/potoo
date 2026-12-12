"use client"

import { zeroAddress } from "viem"
import { useAccount, useReadContracts } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { AgentBird } from "@/components/landing/agent-bird"
import { Checklist } from "@/components/onboarding/checklist"
import { YouDidIt } from "@/components/onboarding/you-did-it"
import { tokenAbi } from "@/lib/abi"
import { contracts } from "@/lib/contracts"
import { useVault, useVaultAddress } from "@/lib/use-vault"

/** True once we know whether this wallet has a vault. */
export const useAccountLoaded = () => useVaultAddress().vault !== undefined

export function GetStarted() {
  const { address } = useAccount()
  const { address: vault, state } = useVault()
  const balances = useReadContracts({
    allowFailure: false,
    contracts: (contracts ? [contracts.usdc, contracts.stock] : []).map((token) => ({ address: token, abi: tokenAbi, functionName: "balanceOf", args: [address ?? zeroAddress], chainId: baseSepolia.id }) as const),
    query: { enabled: Boolean(contracts && address) },
  })
  if (!address || !balances.data || vault === undefined || (vault && !state)) return null
  const idle = state?.holdings.idle
  const funded = Boolean(state?.holdings.position || (idle && (idle.stock > 0 || idle.usdc > 0)))
  if (funded) {
    return <YouDidIt art={<AgentBird mood="alarm" look={0} className="w-32" />} title="You're all set. Sleep well" text="Your money is in your vault and Potoo has your limits. Come back in the morning and read your report." href="/app/report" cta="See your report" />
  }
  return (
    <Checklist
      steps={[
        { title: "Sign in", text: "You have your own wallet.", done: true },
        { title: "Get free test money", text: "Claim test dollars and stock.", done: balances.data.some((b) => b > 0n), href: "/app/faucet", cta: "Get test money" },
        { title: "Open your vault", text: "You set the limits Potoo must keep.", done: Boolean(vault), href: "/app/rules", cta: "Open a vault" },
        { title: "Put money in", text: "Potoo takes it from there.", done: false, href: "/app/rules", cta: "Add money" },
      ]}
    />
  )
}
