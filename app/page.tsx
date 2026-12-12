import { Wordmark } from "@/components/brand/mark"
import { Hero } from "@/components/landing/hero"
import { MotionRoot } from "@/components/landing/motion-root"
import { Nav } from "@/components/landing/nav"
import { getQuotes } from "@/lib/stocks"

const rules = [
  { when: "Market open", then: "Keep a tight range around the feed price." },
  { when: "Market closed", then: "Widen the range as the hours pass." },
  { when: "Price drifts past your limit", then: "Pull out and hold the tokens." },
  { when: "Split or dividend pending", then: "Pull out and open nothing new." },
  { when: "Just before the open", then: "Re-centre for the morning." },
]

const limits = [
  { title: "You set the limits", body: "Choose the most it may use, how wide it may go, and how far price may drift. It starts with Alphabet." },
  { title: "Only you can withdraw", body: "The agent can open, close and collect. It has no way to send your funds elsewhere." },
  { title: "You get a report", body: "Every move is written down with its reason, ready by morning." },
]

export default async function Page() {
  const quotes = await getQuotes()
  return (
    <MotionRoot>
      <Nav links={[{ href: "#night", label: "How it works" }, { href: "#limits", label: "Who controls it" }]} />
      <main>
        <Hero quotes={quotes} />
        <section id="night" className="mx-auto w-full max-w-[1312px] scroll-mt-8 px-4 py-24 sm:px-6">
          <h2 className="text-5xl font-semibold sm:text-6xl">Five rules until morning</h2>
          <p className="mt-6 max-w-xl text-[17px] text-muted">Price feeds freeze all weekend, but the pools keep trading. On weeknights the feed keeps moving, and Potoo follows it with a wider range.</p>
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
          <h2 className="text-5xl font-semibold sm:text-6xl">You hold the keys</h2>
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
        <p>Runs on Base Sepolia. Not available to people in the United States. Providing liquidity can lose money.</p>
      </footer>
    </MotionRoot>
  )
}
