// Adapted from VengeanceUI's stacked-logos (MIT, github.com/Ashutoshx7/VengeanceUI). The animation is in globals.css.

/** Each cell shows two names in turn. */
export function StackedLogos({ pairs }: { pairs: [string, string][] }) {
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4">
      {pairs.map((pair, column) => (
        <li key={pair[0]} className="grid h-24 place-items-center bg-white">
          {pair.map((name, i) => (
            <span key={name} className="stacked-logo col-start-1 row-start-1 font-display text-lg font-semibold tracking-tight" style={{ animationDelay: `${column * 0.25 - i * 4}s` }}>
              {name}
            </span>
          ))}
        </li>
      ))}
    </ul>
  )
}
