import { Coins, FileText, History, LayoutDashboard, TrendingDown, Vault, type LucideIcon } from "lucide-react"

export const APP_NAME = "Potoo"

/** Add a page here once its route works. `short` is for the bar on phones. */
export const navItems: { href: string; label: string; short: string; icon: LucideIcon }[] = [
  { href: "/app", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/app/rules", label: "Your vault", short: "Vault", icon: Vault },
  { href: "/app/report", label: "Morning report", short: "Report", icon: FileText },
  { href: "/app/replay", label: "Replay a night", short: "Replay", icon: History },
  { href: "/app/drill", label: "Test a price jump", short: "Test", icon: TrendingDown },
  { href: "/app/faucet", label: "Free test money", short: "Money", icon: Coins },
]
