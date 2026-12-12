import type { Metadata } from "next"

import { ReplayPlayer } from "@/components/night/replay-player"

export const metadata: Metadata = { title: "Replay | Potoo" }

export default function Page() {
  return (
    <>
      <h1 className="text-5xl font-semibold sm:text-6xl">Replay a real night</h1>
      <p className="mt-4 mb-10 max-w-2xl text-[17px] text-muted">Real prices from Base mainnet, run through Potoo&apos;s rules. This is what the rules would have done, not trades Potoo made.</p>
      <ReplayPlayer />
    </>
  )
}
