"use client"

import { motion } from "motion/react"

import { AgentBird } from "@/components/landing/agent-bird"
import { Coins } from "@/components/onboarding/coins"

export const LAST_STEP = { href: "/app/faucet", label: "Get my free test money" }

function Limit({ label, value, stops }: { label: string; value: string; stops: string[] }) {
  return (
    <div className="rounded-2xl bg-white p-5">
      <p className="flex items-baseline justify-between gap-4 text-[15px]">{label} <span className="font-display text-2xl font-semibold">{value}</span></p>
      <div className="relative mt-4 h-2.5 rounded-full bg-tile">
        <motion.span className="absolute inset-y-0 left-0 rounded-full bg-ink" initial={{ width: stops[0] }} animate={{ width: stops }} transition={{ duration: 1.8, ease: "easeInOut" }} />
        <motion.span className="absolute top-1/2 -mt-3 -ml-3 size-6 rounded-full border-4 border-ink bg-main" initial={{ left: stops[0] }} animate={{ left: stops }} transition={{ duration: 1.8, ease: "easeInOut" }} />
      </div>
    </div>
  )
}

function Asleep() {
  return (
    <div className="relative">
      <AgentBird mood="done" look={0} className="w-44" />
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="absolute -top-2 right-0 font-display text-3xl font-semibold motion-reduce:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0], x: [0, 14, 34], y: [0, -24, -54], scale: [0.6, 1, 1.3] }}
          transition={{ duration: 2.4, delay: i * 0.8, repeat: Infinity }}
        >
          z
        </motion.span>
      ))}
    </div>
  )
}

export const slides: { title: string; body: string; art: React.ReactNode }[] = [
  { title: "Your money can work nights", body: "You earn a cut each time people trade stocks in your pool. Potoo watches it for you, all night.", art: <AgentBird mood="watching" look={-0.6} className="w-48" /> },
  { title: "Grab your free test money", body: "Claim test dollars and test Alphabet stock. It's play money, so you have nothing to lose.", art: <Coins><AgentBird mood="watching" look={-1} className="w-28" /></Coins> },
  { title: "You make the rules", body: "Open your vault, then choose the most Potoo may use and how far the price may drift. Only you can withdraw.", art: <div className="flex w-full max-w-[300px] flex-col gap-3"><Limit label="Most it may use" value="$1,000" stops={["10%", "80%", "50%"]} /><Limit label="Furthest the price may drift" value="1.5%" stops={["80%", "15%", "30%"]} /></div> },
  { title: "Now go to bed", body: "If the price goes past your limit, Potoo takes your money out. You wake up to a report of what it did.", art: <Asleep /> },
]
