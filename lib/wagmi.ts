import { createConfig } from "@privy-io/wagmi"
import { http } from "wagmi"
import { baseSepolia } from "wagmi/chains"

// Privy decides which wallet is connected, so there are no connectors here.
export const wagmiConfig = createConfig({
  chains: [baseSepolia],
  transports: { [baseSepolia.id]: http() },
  ssr: true,
})

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig
  }
}
