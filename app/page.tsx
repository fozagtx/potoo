import Link from "next/link"

import { Wordmark } from "@/components/brand/mark"
import { Closing } from "@/components/landing/closing"
import { Example } from "@/components/landing/example"
import { Hero } from "@/components/landing/hero"
import { MotionRoot } from "@/components/landing/motion-root"
import { Nav } from "@/components/landing/nav"
import { buttonVariants } from "@/components/ui/button"
import { getQuotes } from "@/lib/stocks"

const rules = [
  { when: "Market open", then: "Stay close to the current price, where you earn the most." },
  { when: "Market closed", then: "Cover a wider range of prices, because they can jump." },
  { when: "Price moves past your limit", then: "Take your money out and wait for the next open." },
  { when: "Split or dividend coming", then: "Take your money out, because the price is about to change." },
  { when: "Just before the open", then: "Move back to the current price, ready for the day." },
]

// From the recording in data/night-2026-12-07.json with the default limits. /app/replay plays the same night.
const weekend = [
  { label: "Friday, 4:00 pm", text: "The stock market closes. Potoo covers a wider range of prices.", value: "$285.61" },
  { label: "Friday, 6:10 pm", text: "The pool drops well below the official $282.32. Potoo takes your money out.", value: "$277.89" },
  { label: "Saturday and Sunday", text: "The market is shut. Your money waits outside the pool.", value: "Out" },
  { label: "Monday, 9:30 am", text: "The market opens. Potoo puts your money back to work.", value: "$290.45" },
]

const limits = [
  { title: "You set the limits", body: "Choose how much Potoo may use and how far the price may drift before it pulls out. It starts with one stock, Alphabet." },
  { title: "Only you can withdraw", body: "Potoo can put your money in the pool and take it out. It can't send it anywhere else." },
  { title: "You wake up to a report", body: "Read what it did overnight and why, in plain words." },
]

export default async function Page() {
  const quotes = await getQuotes()
  return (
    <MotionRoot>
      <Nav links={[{ href: "#night", label: "How it works" }, { href: "#limits", label: "Your money" }]} />
      <main>
        <Hero quotes={quotes} />
        <section id="night" className="mx-auto w-full max-w-[1312px] scroll-mt-8 px-4 py-24 sm:px-6">
          <h2 className="text-5xl font-semibold sm:text-6xl">It runs itself, day and night</h2>
          <p className="mt-6 max-w-xl text-[17px] text-muted">Potoo checks the price every five minutes and follows five simple rules. There is nothing for you to do.</p>
          <dl className="mt-12 divide-y divide-border border-t border-ink">
            {rules.map((r) => (
              <div key={r.when} className="grid gap-1 py-6 md:grid-cols-2 md:gap-10">
                <dt className="font-display text-2xl font-semibold tracking-tight">{r.when}</dt>
                <dd className="text-[17px] text-muted">{r.then}</dd>
              </div>
            ))}
          </dl>
        </section>
        <Example
          title="What it would have done on a real weekend"
          body="Real Alphabet prices from 4 to 7 December, run through Potoo's rules. While you were at dinner on Friday, it was already out."
          rows={weekend}
          note="Prices are from the trading pool. This is a replay, not a trade Potoo made."
        >
          <Link href="/app/replay" className={buttonVariants({ variant: "neutral", className: "mt-8" })}>
            Replay the weekend
          </Link>
        </Example>
        <section id="limits" className="mx-auto grid w-full max-w-[1312px] scroll-mt-8 gap-12 px-4 pb-24 sm:px-6 lg:grid-cols-2">
          <h2 className="text-5xl font-semibold sm:text-6xl">You stay in charge</h2>
          <dl className="divide-y divide-border border-y border-border">
            {limits.map((p) => (
              <div key={p.title} className="py-6">
                <dt className="text-[17px] font-medium">{p.title}</dt>
                <dd className="mt-1 text-[17px] text-muted">{p.body}</dd>
              </div>
            ))}
          </dl>
        </section>
        <Closing title="See what it does tonight" body="Potoo is on a test network with free test money. Put some in, go to bed and read the report in the morning." />
      </main>
      <footer className="mx-auto flex w-full max-w-[1312px] flex-wrap items-center justify-between gap-4 border-t border-border px-4 py-8 text-sm text-muted sm:px-6">
        <Wordmark className="text-xl text-ink" />
        <p>Runs on Base Sepolia. Not available to people in the United States. You can lose money in a trading pool.</p>
      </footer>
    </MotionRoot>
  )
}
