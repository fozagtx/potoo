import type { Metadata } from "next"
import Link from "next/link"

import { Wordmark } from "@/components/brand/mark"

export const metadata: Metadata = { title: "Not available | Potoo", robots: { index: false } }

export default function UnavailablePage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-6 py-20">
      <Link href="/" className="text-2xl">
        <Wordmark />
      </Link>
      <h1 className="text-5xl font-semibold">Not available where you are</h1>
      <p className="text-[17px] text-muted">Potoo can&apos;t be used from the United States.</p>
    </main>
  )
}
