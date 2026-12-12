"use client"

import { PrivyProvider } from "@privy-io/react-auth"
import { WagmiProvider } from "@privy-io/wagmi"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import { baseSepolia } from "wagmi/chains"

import { APP_NAME } from "@/components/app-shell/nav-items"
import { Mark } from "@/components/brand/mark"
import { AfterSignIn } from "@/components/onboarding/after-sign-in"
import { wagmiConfig } from "@/lib/wagmi"

/** Sign in with email. Everyone gets a wallet when they first sign in. */
export function Web3Provider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())
  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID!}
      config={{
        appearance: {
          theme: "light",
          accentColor: "#111110",
          logo: <Mark className="mx-auto size-14" />,
          landingHeader: `Sign in to ${APP_NAME}`,
        },
        loginMethods: ["email"],
        embeddedWallets: { ethereum: { createOnLogin: "all-users" } },
        defaultChain: baseSepolia,
        supportedChains: [baseSepolia],
      }}
    >
      <QueryClientProvider client={queryClient}>
        <WagmiProvider config={wagmiConfig}>
          <AfterSignIn />
          {children}
        </WagmiProvider>
      </QueryClientProvider>
    </PrivyProvider>
  )
}
