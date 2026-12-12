import { ArrowLeftRight, Check, Clock, FileText, LogOut, MessageSquareText, Moon, SlidersHorizontal, Sunrise } from "lucide-react"
import Link from "next/link"

import { Wordmark } from "@/components/brand/mark"
import { Bento, BentoCard, Section } from "@/components/landing/bento"
import { Closing } from "@/components/landing/closing"
import { Hero } from "@/components/landing/hero"
import { MotionRoot } from "@/components/landing/motion-root"
import { Nav } from "@/components/landing/nav"
import { buttonVariants } from "@/components/ui/button"
import { HighlightGrid } from "@/components/ui/highlight-grid"
import { SharedTooltipAvatars } from "@/components/ui/shared-tooltip-avatars"
import { StackedLogos } from "@/components/ui/stacked-logos"
import { ThreeCards, type Card } from "@/components/ui/three-cards"
import { getQuotes, STOCKS } from "@/lib/stocks"

const cards: Card[] = [
  {
    name: "Before bed", big: "$1,000", icon: <SlidersHorizontal />,
    description: "Pick the most Potoo may use. You can change it any time.",
    points: [{ icon: <Check />, label: "You choose how far the price may drift" }, { icon: <Check />, label: "Your money sits in your own vault" }, { icon: <Check />, label: "Starts with one stock, Alphabet" }],
  },
  {
    name: "While you sleep", big: "Every 5 min", icon: <Moon />, featured: true,
    description: "Potoo checks the price, all night and all weekend.",
    points: [{ icon: <ArrowLeftRight />, label: "Earns you a cut of each trade" }, { icon: <LogOut />, label: "Pulls out when the price goes wrong" }, { icon: <Clock />, label: "Goes back in when the market opens" }],
  },
  {
    name: "In the morning", big: "1 report", icon: <Sunrise />,
    description: "Read what it did overnight and why.",
    points: [{ icon: <MessageSquareText />, label: "Plain words, written by OpenServ" }, { icon: <FileText />, label: "Numbers straight from its own log" }, { icon: <Check />, label: "Take your money out whenever you like" }],
  },
]

// From the recording in data/night-2026-12-07.json with the default limits. /app/replay plays the same night.
const weekend = [
  { when: "Friday, 4:00 pm", what: "The stock market closes. Potoo covers a wider range of prices.", price: "$285.61" },
  { when: "Friday, 6:10 pm", what: "The pool drops well below the official $282.32. Potoo takes your money out.", price: "$277.89" },
  { when: "Saturday and Sunday", what: "The market is shut. Your money waits outside the pool.", price: "Out" },
  { when: "Monday, 9:30 am", what: "The market opens. Potoo puts your money back to work.", price: "$290.45" },
]

export default async function Page() {
  const quotes = await getQuotes()
  return (
    <MotionRoot>
      <Nav links={[{ href: "#night", label: "How it works" }, { href: "#limits", label: "Your money" }]} />
      <main>
        <Hero quotes={quotes} />
        <Section id="night" title="It runs itself, day and night">
          <ThreeCards cards={cards} />
        </Section>
        <Section id="limits" title="You stay in charge">
          <Bento>
            <BentoCard title="Five simple rules" body="The same situation always gets the same answer. No guessing." className="lg:col-span-2">
              <HighlightGrid
                className="sm:min-h-[280px]"
                rows={[
                  [
                    { label: "Market open", text: "Stay close to the current price, where you earn the most." },
                    { label: "Market closed", text: "Cover a wider range of prices, because they can jump." },
                    { label: "Price past your limit", text: "Take your money out and wait for the next open." },
                  ],
                  [
                    { label: "Split or dividend coming", text: "Take your money out, because the price is about to change." },
                    { label: "Just before the open", text: "Move back to the current price, ready for the day." },
                  ],
                ]}
              />
            </BentoCard>
            <BentoCard title="What it would have done on a real weekend" className="lg:row-span-2">
              <ol className="flex flex-1 flex-col justify-evenly divide-y divide-border border-y border-border">
                {weekend.map((w) => (
                  <li key={w.when} className="py-4">
                    <p className="flex items-baseline justify-between gap-4 font-medium">
                      {w.when} <span className="tabular-nums">{w.price}</span>
                    </p>
                    <p className="mt-1 text-[15px] text-muted">{w.what}</p>
                  </li>
                ))}
              </ol>
              <div>
                <p className="text-sm text-muted">Real Alphabet prices from 4 to 7 December. This is a replay, not a trade Potoo made.</p>
                <Link href="/app/replay" className={buttonVariants({ variant: "neutral", className: "mt-5" })}>
                  Replay the weekend
                </Link>
              </div>
            </BentoCard>
            <BentoCard tone="yellow" title="Only you can withdraw" body="Potoo can put your money in the pool and take it out. It can't send it anywhere else." />
            <BentoCard title="The one catch" body="You can still lose money in a trading pool. And if Potoo goes offline, it can't pull your money out, but you can." />
            <BentoCard title="Watches four, trades one" body="You see live prices for all four stocks. Potoo trades Alphabet first.">
              <SharedTooltipAvatars items={STOCKS.map((s) => ({ name: s.name, image: `/stocks/${s.symbol}.png` }))} />
            </BentoCard>
            <BentoCard title="Built with" className="lg:col-span-2">
              <StackedLogos pairs={[["OpenServ", "Foundry"], ["Base", "ConnectKit"], ["Chainlink", "viem"], ["Uniswap", "Aerodrome"]]} />
            </BentoCard>
          </Bento>
        </Section>
        <div className="pt-24">
          <Closing title="See what it does tonight" body="Potoo is on a test network with free test money. Put some in, go to bed and read the report in the morning." />
        </div>
      </main>
      <footer className="mx-auto flex w-full max-w-[1312px] flex-wrap items-center justify-between gap-4 border-t border-border px-4 py-8 text-sm text-muted sm:px-6">
        <Wordmark className="text-xl text-ink" />
        <p>Runs on Base Sepolia. Not available to people in the United States. You can lose money in a trading pool.</p>
      </footer>
    </MotionRoot>
  )
}
