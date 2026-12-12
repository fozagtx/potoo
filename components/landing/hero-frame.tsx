import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { StaggeredGrid, type Panel } from "@/components/ui/staggered-grid"

/** Headline, one button, then the live product rising into place. */
export function HeroFrame({ title, lede, tiles, panels }: { title: [string, string]; lede: string; tiles: React.ReactNode[][]; panels: Panel[] }) {
  return (
    <section className="mx-auto w-full max-w-[1360px] px-4 pt-14 sm:px-6 sm:pt-16">
      <div className="flex flex-col items-center text-center">
        <h1 className="text-[clamp(3rem,11.5vw,10.5rem)] leading-[0.9] font-semibold tracking-[-0.035em]">
          <span className="block">{title[0]}</span> <span className="block">{title[1]}</span>
        </h1>
        <p className="mt-8 max-w-2xl text-xl leading-normal text-muted sm:text-2xl">{lede}</p>
        <Link href="/app" className={buttonVariants({ size: "lg", className: "mt-8" })}>
          Try it free
        </Link>
      </div>
      <div className="mt-14">
        <StaggeredGrid tiles={tiles} panels={panels} />
      </div>
    </section>
  )
}
