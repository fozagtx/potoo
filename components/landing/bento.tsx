import { cn } from "@/lib/utils"

export function Bento({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 lg:grid-cols-3">{children}</div>
}

const TONES = { white: "border border-border bg-white", yellow: "bg-main" }

/** One bento cell. The text sits on top and whatever it shows sits underneath. */
export function BentoCard({ title, body, tone = "white", className, children }: { title: string; body?: string; tone?: keyof typeof TONES; className?: string; children?: React.ReactNode }) {
  return (
    <article className={cn("flex flex-col justify-between gap-8 rounded-[28px] p-6 sm:p-7", TONES[tone], className)}>
      <div>
        <h3 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance">{title}</h3>
        {body && <p className={cn("mt-3 max-w-md text-[17px]", tone === "white" ? "text-muted" : "text-ink")}>{body}</p>}
      </div>
      {children}
    </article>
  )
}

export function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mx-auto w-full max-w-[1360px] scroll-mt-8 px-4 pt-24 sm:px-6">
      <h2 className="mb-10 text-5xl font-semibold text-balance sm:text-6xl">{title}</h2>
      {children}
    </section>
  )
}
