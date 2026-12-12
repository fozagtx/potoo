import { Cheer } from "@/components/fx/cheer"
import { explorer } from "@/lib/contracts"
import type { TxState } from "@/lib/use-transaction"

const TxLink = ({ hash }: { hash: string }) => (
  <a href={`${explorer}/tx/${hash}`} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-4">See the transaction</a>
)

/** Where a transaction has got to, in one sentence. */
export function TxStatus({ state, done }: { state: TxState; done: string }) {
  return (
    <div role="status" className="mt-3 min-h-6 text-[15px] text-muted">
      {state.status === "checking" && "Checking."}
      {state.status === "signing" && `${state.label}: confirm in your wallet${state.steps > 1 ? ` (step ${state.step} of ${state.steps})` : ""}.`}
      {state.status === "pending" && `${state.label}: waiting for Base Sepolia.`}
      {state.status === "done" && <span className="text-ink"><Cheer />{done} <TxLink hash={state.hash} /></span>}
      {state.status === "failed" && <span className="text-red">{state.message} {state.hash && <TxLink hash={state.hash} />}</span>}
    </div>
  )
}
