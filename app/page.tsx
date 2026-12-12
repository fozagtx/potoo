import { Wordmark } from "@/components/brand/mark"
import { Hero } from "@/components/landing/hero"
import { MotionRoot } from "@/components/landing/motion-root"
import { Nav } from "@/components/landing/nav"
import { getQuotes } from "@/lib/stocks"

const rules = [
  { when: "Market open", then: "Keep your money working close to the current price." },
  { when: "Market closed", then: "Give the price more room." },
  { when: "Price moves past your limit", then: "Take your money out and wait for the next open." },
  { when: "Split or dividend coming", then: "Take your money out and stay out." },
  { when: "Just before the open", then: "Get back in position for the day." },
]

const limits = [
  { title: "You set the limits", body: "Choose how much Potoo may use, and how far the pool may be from the official price. It starts with one stock, Alphabet." },
  { title: "Only you can withdraw", body: "Potoo can put your money in the pool and take it out. It can't send it anywhere else." },
  { title: "You get a report", body: "In the morning, read what it did and why." },
]

export default async function Page() {
  const quotes = await getQuotes()
  return (
    <MotionRoot>
      <Nav links={[{ href: "#night", label: "How it works" }, { href: "#limits", label: "Your money" }]} />
      <main>
        <Hero quotes={quotes} />
        <section id="night" className="mx-auto w-full max-w-[1312px] scroll-mt-8 px-4 py-24 sm:px-6">
          <h2 className="text-5xl font-semibold sm:text-6xl">Five rules until morning</h2>
          <p className="mt-6 max-w-xl text-[17px] text-muted">Stock trading pools never close, but you have to sleep. Potoo checks the price every five minutes and follows the same five rules each time.</p>
          <dl className="mt-12 divide-y divide-border border-t border-ink">
            {rules.map((r) => (
              <div key={r.when} className="grid gap-1 py-6 md:grid-cols-2 md:gap-10">
                <dt className="font-display text-2xl font-semibold tracking-tight">{r.when}</dt>
                <dd className="text-[17px] text-muted">{r.then}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section id="limits" className="mx-auto grid w-full max-w-[1312px] scroll-mt-8 gap-12 px-4 pb-24 sm:px-6 lg:grid-cols-2">
          <h2 className="text-5xl font-semibold sm:text-6xl">What Potoo can do with your money</h2>
          <dl className="divide-y divide-border border-y border-border">
            {limits.map((p) => (
              <div key={p.title} className="py-6">
                <dt className="text-[17px] font-medium">{p.title}</dt>
                <dd className="mt-1 text-[17px] text-muted">{p.body}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <footer className="mx-auto flex w-full max-w-[1312px] flex-wrap items-center justify-between gap-4 border-t border-border px-4 py-8 text-sm text-muted sm:px-6">
        <Wordmark className="text-xl text-ink" />
        <p>Runs on Base Sepolia. Not available to people in the United States. You can lose money in a trading pool.</p>
      </footer>
    </MotionRoot>
  )
}
