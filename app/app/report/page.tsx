import type { Metadata } from "next"

import { MorningReport } from "@/components/night/morning-report"

export const metadata: Metadata = { title: "Morning report | Potoo" }

export default function Page() {
  return (
    <>
      <h1 className="text-5xl font-semibold sm:text-6xl">Morning report</h1>
      <p className="mt-4 mb-10 max-w-2xl text-[17px] text-muted">Every move from the night, with its reason. All numbers come from the log.</p>
      <MorningReport />
    </>
  )
}
