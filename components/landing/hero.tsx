import { FileText, Moon, SlidersHorizontal, Sunrise, TrendingUp } from "lucide-react"

import { HeroFrame } from "@/components/landing/hero-frame"
import { PanelList, PanelText } from "@/components/ui/staggered-grid"

import { STOCKS, type Quote } from "@/lib/stocks"

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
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
        {
          title: "Live prices",
          icon: <TrendingUp />,
          content: (
            <PanelList
              title="Live prices"
              rows={STOCKS.map((s) => {
                const q = quotes?.find((x) => x.symbol === s.symbol)
                return { image: logo(s.symbol), label: s.name, text: q && `Official price ${usd.format(q.feedUsd)}`, value: q ? usd.format(q.poolUsd) : "No price" }
              })}
            />
          ),
        },
        {
          title: "Your limits",
          icon: <SlidersHorizontal />,
          content: (
            <PanelList
              title="You set the limits"
              rows={[
                { label: "Most it may use", text: "The rest stays in your vault", value: "$1,000" },
                { label: "Furthest the price may drift", text: "Past this, it pulls your money out", value: "1.5%" },
                { label: "Who can withdraw", text: "Potoo can't", value: "Only you" },
              ]}
              note="These are the starting limits. Change them any time."
            />
          ),
        },
        {
          title: "Morning report",
          icon: <FileText />,
          content: (
            <PanelText title="Wake up to a report" note="Written by OpenServ in a test on real prices from 4 to 7 December.">
              &ldquo;Potoo closed out because the pool price had slipped below the official price by more than the limit you set.&rdquo;
            </PanelText>
          ),
        },
      ]}
    />
  )
}
