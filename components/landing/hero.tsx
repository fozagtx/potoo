"use client"

import { BellOff, Moon, Sunrise } from "lucide-react"
import Link from "next/link"

import { MarketTable } from "@/components/app-shell/market-table"
import { HeroFrame, IconSticker, StockSticker, type StickerDef } from "@/components/landing/stickers"
import { buttonVariants } from "@/components/ui/button"
import type { Quote } from "@/lib/stocks"

const stickers: StickerDef[] = [
  { x: 11, y: 27, depth: 22, rotate: -8, desktopOnly: true, node: <IconSticker icon={Moon} size="size-28" /> },
  { x: 15, y: 73, depth: 30, rotate: 7, desktopOnly: true, node: <StockSticker symbol="NVDAc" /> },
  { x: 86, y: 25, depth: 26, rotate: 8, desktopOnly: true, node: <IconSticker icon={BellOff} size="size-20" /> },
  { x: 89, y: 72, depth: 32, rotate: -7, desktopOnly: true, node: <IconSticker icon={Sunrise} size="size-28" /> },
]

export function Hero({ quotes }: { quotes: Quote[] | null }) {
  return (
    <HeroFrame title={["Earn on stocks", "while you sleep"]} lede="Potoo puts your money where people trade stock tokens, so you earn a cut of each trade. If the price goes wrong at 3am, it pulls your money out." stickers={stickers} stage={<MarketTable quotes={quotes} />}>
      <Link href="/app" className={buttonVariants({ size: "lg" })}>
        Try it free
      </Link>
    </HeroFrame>
  )
}
