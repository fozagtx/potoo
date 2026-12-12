"use client"

// Adapted from VengeanceUI's pricing-section (MIT, github.com/Ashutoshx7/VengeanceUI): same cards, no prices or billing.
import { motion } from "motion/react"

export type Card = { name: string; big: string; description: string; icon: React.ReactNode; points: { icon: React.ReactNode; label: string }[]; featured?: boolean }

const DOTS = {
  backgroundImage: "radial-gradient(circle, rgb(17 17 16 / 0.09) 0.7px, transparent 1.1px)",
  backgroundSize: "3px 3px",
  maskImage: "radial-gradient(55% 32% at 0% 0%, #000, transparent 80%)",
}

export function ThreeCards({ cards }: { cards: Card[] }) {
  return (
    <ul className="grid gap-4 lg:grid-cols-3">
      {cards.map((card, i) => (
        <motion.li
          key={card.name}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.06 * i }}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            e.currentTarget.style.setProperty("--spot-x", `${e.clientX - r.left}px`)
            e.currentTarget.style.setProperty("--spot-y", `${e.clientY - r.top}px`)
          }}
          className="group relative isolate flex flex-col overflow-hidden rounded-[28px] border border-border bg-white p-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{ background: `radial-gradient(90% 170px at 16% 0%, rgb(255 200 30 / ${card.featured ? 0.85 : 0.4}) 0%, rgb(255 200 30 / ${card.featured ? 0.3 : 0.12}) 50%, transparent 100%)` }}
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={DOTS} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{ background: "radial-gradient(260px circle at var(--spot-x, 50%) var(--spot-y, 0%), rgb(255 200 30 / 0.22), transparent 70%)" }}
          />
          <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-2xl bg-main [&>svg]:size-5">
            {card.icon}
          </span>
          <h3 className="mt-7 text-lg font-medium">{card.name}</h3>
          <p className="mt-2 font-display text-5xl font-semibold tracking-tight">{card.big}</p>
          <p className="mt-4 text-[17px] text-muted lg:min-h-[3lh] xl:min-h-[2lh]">{card.description}</p>
          <ul className="mt-6 space-y-4 border-t border-border pt-6">
            {card.points.map((p) => (
              <li key={p.label} className="flex items-start gap-3 text-[15px] leading-5">
                <span aria-hidden="true" className="mt-0.5 shrink-0 text-muted [&>svg]:size-4">{p.icon}</span>
                {p.label}
              </li>
            ))}
          </ul>
        </motion.li>
      ))}
    </ul>
  )
}
