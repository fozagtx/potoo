import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from "viem"

const REASONS: Record<string, string> = {
  TransfersPaused: "The stock token is paused, so it can't move right now. Try again later.",
  ClaimedRecently: "You already claimed this in the last hour.",
  AlreadyHasVault: "This wallet already has a vault.",
  BadLimits: "Those limits can't be used. Check each field.",
  NotOwner: "Only the owner of this vault can do that.",
  ERC20InsufficientBalance: "You don't have enough tokens for this.",
  ERC20InsufficientAllowance: "The approval hasn't gone through yet. Try again.",
}

/** One plain sentence for anything that can go wrong while sending a transaction. */
export function txErrorMessage(error: unknown): string {
  // Privy throws plain errors, for example when its window is closed.
  if (!(error instanceof BaseError) && /reject|exited|cancel|denied/i.test(String((error as Error)?.message))) return "You cancelled the request."
  if (!(error instanceof BaseError)) return "Something went wrong. Nothing more was sent."
  if (error.walk((e) => e instanceof UserRejectedRequestError || (e as { code?: number }).code === 4001)) return "You rejected the request in your wallet."

  const revert = error.walk((e) => e instanceof ContractFunctionRevertedError)
  if (revert instanceof ContractFunctionRevertedError) {
    const name = revert.data?.errorName
    const reason = revert.reason ?? ""
    if (name && name in REASONS) return REASONS[name]
    if (/slippage/i.test(reason)) return "The price moved while you were confirming. Try again."
    if (/too old/i.test(reason)) return "The request waited too long. Try again."
  }
  if (/insufficient funds|exceeds the balance of the account/i.test(error.message)) return "You need a little more test ETH to pay for the transaction."
  return "The transaction failed. Your tokens were not moved by this step."
}
