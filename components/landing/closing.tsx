import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

export function Closing({ title, body }: { title: string; body: string }) {
  return (
    <section className="mx-auto w-full max-w-[1360px] px-4 pb-16 sm:px-6">
      <div className="flex flex-col items-center rounded-[28px] bg-main px-6 py-20 text-center sm:py-28">
        <h2 className="max-w-4xl text-5xl leading-[0.95] font-semibold text-balance sm:text-7xl">{title}</h2>
        <p className="mt-6 max-w-lg text-lg text-ink sm:text-xl">{body}</p>
        <Link href="/app" className={buttonVariants({ size: "lg", className: "mt-8" })}>
          Try it free
        </Link>
      </div>
    </section>
  )
}
