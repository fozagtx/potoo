"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { navItems } from "@/components/app-shell/nav-items"
import { cn } from "@/lib/utils"

/** The menu: a list in the sidebar, or a bar along the bottom on phones. */
export function AppNav({ bar = false }: { bar?: boolean }) {
  const path = usePathname()
  return (
    <nav aria-label="App" className={bar ? "flex" : "flex flex-col gap-1"}>
      {navItems.map(({ href, label, short, icon: Icon }) => {
        const active = path === href
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center font-medium transition-colors",
              bar ? "min-h-14 min-w-0 flex-1 flex-col justify-center gap-1 text-[11px]" : "min-h-12 gap-3 rounded-2xl px-4 text-[16px]",
              active ? "text-ink" : "text-muted hover:text-ink",
              !bar && (active ? "bg-main" : "hover:bg-tile"),
            )}
          >
            <span className={cn(bar && "rounded-full px-3 py-0.5", bar && active && "bg-main")}><Icon className="size-5 shrink-0" aria-hidden="true" /></span>
            {bar ? short : label}
          </Link>
        )
      })}
    </nav>
  )
}
