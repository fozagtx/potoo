import Link from "next/link"

import { Wordmark } from "@/components/brand/mark"
import { ConnectButton } from "@/components/wallet/connect-button"

export function Nav({ links }: { links: { href: string; label: string }[] }) {
  return (
    <header className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-4 sm:px-16">
      <Link href="/" className="flex min-h-11 items-center text-2xl">
        <Wordmark />
      </Link>
      <div className="flex items-center gap-8">
        <nav className="flex items-center gap-8 max-md:hidden" aria-label="Sections">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="flex min-h-11 items-center text-[15px] text-muted hover:text-ink">
              {l.label}
            </Link>
          ))}
        </nav>
        <ConnectButton />
      </div>
    </header>
  )
}
