import Link from "next/link"
import { Suspense } from "react"

import { AppNav } from "@/components/app-shell/app-nav"
import { Wordmark } from "@/components/brand/mark"
import { ConnectButton } from "@/components/wallet/connect-button"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link href="/" className="flex min-h-11 items-center text-2xl">
            <Wordmark />
          </Link>
          <Suspense>
            <AppNav />
          </Suspense>
          <ConnectButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-10 sm:px-6 sm:py-14">{children}</main>
      <footer className="mx-auto w-full max-w-[1200px] px-4 py-8 text-sm text-muted sm:px-6">
        Test network: Base Sepolia. Prices come from Base mainnet. Not available to people in the United States.
      </footer>
    </>
  )
}
