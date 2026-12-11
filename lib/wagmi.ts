import { createConfig, http } from "wagmi"
import { baseSepolia } from "wagmi/chains"
import { baseAccount, injected } from "wagmi/connectors"

import { APP_NAME } from "@/components/app-shell/nav-items"

// Base Account ships without an icon, so the connect window needs one from us.
const base = baseAccount({ appName: APP_NAME })
const baseAccountConnector: typeof base = (config) => ({ ...base(config), icon: "/base-account.svg" })

// Browser wallets, plus Base Account for people without an extension (phones included).
export const wagmiConfig = createConfig({
  chains: [baseSepolia],
  connectors: [injected(), baseAccountConnector],
  transports: { [baseSepolia.id]: http() },
  ssr: true,
})

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig
  }
}
