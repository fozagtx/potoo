import Link from "next/link"
import { Suspense } from "react"

import { AppNav } from "@/components/app-shell/app-nav"
import { Wordmark } from "@/components/brand/mark"
import { MotionRoot } from "@/components/landing/motion-root"
import { Tour, TourButton } from "@/components/onboarding/tour"
import { ConnectButton } from "@/components/wallet/connect-button"

const FOCUS = "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ink"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionRoot>
      <div className="flex flex-1 max-lg:flex-col">
        <aside className="sticky top-0 flex h-dvh w-64 shrink-0 flex-col justify-between border-r border-border bg-white p-4 max-lg:hidden">
          <div>
            <Link href="/" className="mb-6 flex min-h-14 items-center px-4 text-3xl">
              <Wordmark />
            </Link>
            <Suspense>
              <AppNav />
            </Suspense>
          </div>
          <div className="flex flex-col gap-3">
            <TourButton className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-[16px] font-medium text-muted hover:bg-tile hover:text-ink ${FOCUS}`} />
            <ConnectButton className="w-full" />
          </div>
        </aside>

        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-white px-4 py-2.5 lg:hidden">
          <Link href="/" className="flex min-h-11 items-center text-2xl">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-2">
            <TourButton compact className={`flex size-11 items-center justify-center rounded-full text-muted ${FOCUS}`} />
            <ConnectButton />
          </div>
        </header>

        <div className="flex min-w-0 flex-1 flex-col max-lg:pb-20">
          <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-8 sm:py-12">{children}</main>
          <footer className="mx-auto w-full max-w-[1200px] px-4 py-8 text-sm text-muted sm:px-8">
            Test network: Base Sepolia. Prices come from Base mainnet. Not available to people in the United States.
          </footer>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
          <Suspense>
            <AppNav bar />
          </Suspense>
        </div>
      </div>
      <Tour />
    </MotionRoot>
  )
}
