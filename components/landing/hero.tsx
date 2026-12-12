import { FileText, Moon, SlidersHorizontal, Sunrise, TrendingUp } from "lucide-react"

import { HeroFrame } from "@/components/landing/hero-frame"
import { LimitsPanel, ReportPanel, WatchPanel } from "@/components/landing/hero-panels"
import type { Quote } from "@/lib/stocks"

const logo = (symbol: string) => `/stocks/${symbol}.png`
// eslint-disable-next-line @next/next/no-img-element -- local icon
const tile = (symbol: string) => <img key={symbol} src={logo(symbol)} alt="" className="size-16 rounded-2xl" />
const moon = <Moon key="moon" className="size-10" strokeWidth={1.75} />
const sunrise = <Sunrise key="sunrise" className="size-10" strokeWidth={1.75} />

const tiles = [
  [tile("NVDAc"), moon, tile("AAPLc")],
  [tile("GOOGLc"), tile("METAc"), sunrise],
  [moon, tile("NVDAc"), tile("GOOGLc")],
  [tile("AAPLc"), sunrise, tile("METAc")],
]

export function Hero({ quotes }: { quotes: Quote[] | null }) {
  return (
    <HeroFrame
      title={["Earn on stocks", "while you sleep"]}
      lede="Potoo puts your money where people trade stock tokens, so you earn a cut of each trade. If the price goes wrong at 3am, it pulls your money out."
      tiles={tiles}
      panels={[
        { title: "Live prices", icon: <TrendingUp />, content: <WatchPanel quotes={quotes} /> },
        { title: "Your limits", icon: <SlidersHorizontal />, content: <LimitsPanel /> },
        { title: "Morning report", icon: <FileText />, content: <ReportPanel /> },
      ]}
    />
  )
}
