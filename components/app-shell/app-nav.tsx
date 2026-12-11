"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { navItems } from "@/components/app-shell/nav-items"
import { cn } from "@/lib/utils"

export function AppNav() {
  const path = usePathname()
  return (
    <nav aria-label="App" className="flex gap-1 overflow-x-auto max-md:order-last max-md:w-full">
      {navItems.map((n) => {
        const active = path === n.href
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={cn("flex min-h-11 items-center rounded-full px-4 text-[15px] font-medium whitespace-nowrap", active ? "bg-tile text-ink" : "text-muted hover:text-ink")}
          >
            {n.label}
          </Link>
        )
      })}
    </nav>
  )
}
