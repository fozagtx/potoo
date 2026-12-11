"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ConnectKitProvider } from "connectkit"
import { useState } from "react"
import { WagmiProvider } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { wagmiConfig } from "@/lib/wagmi"

const theme = {
  "--ck-font-family": "var(--font-inter), sans-serif",
  "--ck-border-radius": "16px",
  "--ck-overlay-background": "rgba(0, 0, 0, 0.36)",
  "--ck-body-background": "#FFFFFF",
  "--ck-body-color": "#111110",
  "--ck-body-color-muted": "#5E5B54",
  "--ck-body-action-color": "#5E5B54",
  "--ck-body-background-secondary": "#F4F3EF",
  "--ck-body-background-tertiary": "#F4F3EF",
  "--ck-modal-box-shadow": "0 40px 80px -30px rgba(40, 30, 0, 0.28)",
  "--ck-primary-button-background": "#F4F3EF",
  "--ck-primary-button-hover-background": "#E4E1D9",
  "--ck-primary-button-color": "#111110",
  "--ck-primary-button-border-radius": "999px",
  "--ck-primary-button-font-weight": "500",
  "--ck-secondary-button-background": "#111110",
  "--ck-secondary-button-hover-background": "#33322F",
  "--ck-secondary-button-color": "#FFFFFF",
  "--ck-secondary-button-border-radius": "999px",
  "--ck-focus-color": "#111110",
  "--ck-spinner-color": "#FFC81E",
  "--ck-tooltip-background": "#111110",
  "--ck-tooltip-color": "#FFFFFF",
}

export function Web3Provider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ConnectKitProvider mode="light" customTheme={theme} options={{ initialChainId: baseSepolia.id, enforceSupportedChains: false, hideBalance: true }}>
          {children}
        </ConnectKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
