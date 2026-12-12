import { Reveal } from "@/components/landing/stickers"

export type ExampleRow = { label: string; text: string; value: string }

/** A worked example: what it is on the left, the numbers on the right. */
export function Example({ title, body, rows, total, note, children }: { title: string; body: string; rows: ExampleRow[]; total?: { text: string; value: string }; note: string; children?: React.ReactNode }) {
  return (
    <section className="mx-auto grid w-full max-w-[1312px] items-center gap-12 px-4 pt-4 pb-24 sm:px-6 lg:grid-cols-2">
      <div>
        <h2 className="max-w-xl text-5xl font-semibold text-balance sm:text-6xl">{title}</h2>
        <p className="mt-6 max-w-md text-[17px] text-muted">{body}</p>
        {children}
      </div>
      <Reveal>
        <div className="rounded-[28px] border border-border bg-white px-5 sm:px-8">
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.label} className="flex items-start justify-between gap-6 py-5">
                <div>
                  <p className="text-[17px] font-medium">{r.label}</p>
                  <p className="mt-0.5 text-[15px] text-muted">{r.text}</p>
                </div>
                <p className="shrink-0 pt-px text-[17px] font-medium tabular-nums">{r.value}</p>
              </li>
            ))}
          </ul>
          {total && (
            <p className="flex items-baseline justify-between gap-6 border-t border-ink py-6">
              <span className="text-[17px] font-medium">{total.text}</span>
              <span className="font-display text-4xl font-semibold tracking-tight tabular-nums">{total.value}</span>
            </p>
          )}
        </div>
        <p className="mt-4 px-5 text-sm text-muted sm:px-8">{note}</p>
      </Reveal>
    </section>
  )
}
