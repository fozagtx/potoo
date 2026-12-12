import type { Metadata } from "next"

import { GapDrill } from "@/components/night/gap-drill"

export const metadata: Metadata = { title: "Gap drill | Potoo" }

export default function Page() {
  return (
    <>
      <h1 className="text-5xl font-semibold sm:text-6xl">What if Monday gaps?</h1>
      <p className="mt-4 mb-10 max-w-2xl text-[17px] text-muted">Pick where the stock opens on Monday. See the same money left alone, and looked after by Potoo. Sometimes Potoo does worse.</p>
      <GapDrill />
    </>
  )
}
