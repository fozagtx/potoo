"use client"

import { zeroAddress } from "viem"

import { TxStatus } from "@/components/night/tx-status"
import { Button } from "@/components/ui/button"
import { vaultAbi } from "@/lib/abi"
import { contracts } from "@/lib/contracts"
import { closeMinimums, type VaultState } from "@/lib/night/vault"
import { useTransaction } from "@/lib/use-transaction"

/** Leave with everything, or switch the agent off. Neither needs the agent or the worker. */
export function WithdrawForm({ vault }: { vault: VaultState }) {
  const exit = useTransaction()
  const agent = useTransaction()
  const { idle, position } = vault.holdings
  const empty = !position && idle.stock === 0 && idle.usdc === 0
  const agentOn = vault.agent !== zeroAddress

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 className="text-xl font-semibold tracking-tight">Withdraw</h2>
      <p className="mt-1 mb-5 text-[15px] text-muted">Closes any open range and sends everything to your wallet in one transaction. It works even if Potoo is offline.</p>
      <Button
        variant="neutral" disabled={exit.busy || empty}
        onClick={() => void exit.run({
          label: "Withdraw everything",
          call: () => {
            const [min0, min1] = position ? closeMinimums(position, vault, 0.01) : [0n, 0n]
            return { address: vault.address, abi: vaultAbi, functionName: "exit", args: [min0, min1, BigInt(Math.floor(Date.now() / 1000) + 1200)] }
          },
        })}
      >
        Withdraw everything
      </Button>
      {empty && exit.state.status === "idle" && <p className="mt-3 text-[15px] text-muted">Your vault is empty.</p>}
      <TxStatus state={exit.state} done="Everything is back in your wallet." />

      <div className="mt-4 border-t border-border pt-5">
        <p className="font-medium">{agentOn ? "The agent is on" : "The agent is off"}</p>
        <p className="mt-1 mb-4 text-[15px] text-muted">{agentOn ? "Switch it off and it can do nothing. An open range stays open until you withdraw." : "Nobody is watching this vault. Switch the agent on to start again."}</p>
        <Button
          variant="neutral" disabled={agent.busy}
          onClick={() => void agent.run({
            label: agentOn ? "Switch the agent off" : "Switch the agent on",
            call: () => ({ address: vault.address, abi: vaultAbi, functionName: "setAgent", args: [agentOn ? zeroAddress : contracts!.agent] }),
          })}
        >
          {agentOn ? "Switch the agent off" : "Switch the agent on"}
        </Button>
        <TxStatus state={agent.state} done="Done." />
      </div>
    </div>
  )
}
