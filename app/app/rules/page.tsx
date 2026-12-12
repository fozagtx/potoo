import type { Metadata } from "next"

import { VaultPanel } from "@/components/night/vault-panel"

export const metadata: Metadata = { title: "Your vault | Potoo" }

export default function Page() {
  return (
    <>
      <h1 className="text-5xl font-semibold sm:text-6xl">Your vault</h1>
      <p className="mt-4 mb-10 max-w-2xl text-[17px] text-muted">Set the limits once. The agent works inside them, and only you can withdraw.</p>
      <VaultPanel />
    </>
  )
}
