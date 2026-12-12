import { contracts, explorer } from "@/lib/contracts"
import { MAINNET } from "@/lib/night/mainnet"

const MAINNET_EXPLORER = "https://basescan.org"

const ExternalLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center font-medium underline decoration-outline underline-offset-4 hover:decoration-ink">{children}</a>
)

/** The plain list of what is live data and what is a stand-in. */
export function WhatsReal() {
  const real = [
    ["Feed price", "Chainlink, on Base mainnet", `${MAINNET_EXPLORER}/address/${MAINNET.feed}`],
    ["Pool price", "Aerodrome, on Base mainnet", `${MAINNET_EXPLORER}/address/${MAINNET.pool}`],
    ["Splits and pauses", "Read from the stock token on Base mainnet", `${MAINNET_EXPLORER}/address/${MAINNET.token}`],
  ]
  const test = contracts && [
    ["Vaults", "Our contract, on Base Sepolia", `${explorer}/address/${contracts.factory}`],
    ["Pool", "Uniswap V3 on Base Sepolia, standing in for Aerodrome", `${explorer}/address/${contracts.pool}`],
    ["Alphabet token", "A test copy with no value and no link to any share", `${explorer}/address/${contracts.stock}`],
    ["USDC", "A test copy with no value", `${explorer}/address/${contracts.usdc}`],
    ["Feed copy", "Our keeper writes the mainnet price here", `${explorer}/address/${contracts.feed}`],
  ]
  return (
    <section aria-labelledby="real">
      <h2 id="real" className="text-3xl font-semibold">What&apos;s real, what&apos;s test</h2>
      <p className="mt-2 max-w-2xl text-[17px] text-muted">Base Sepolia, with prices mirrored from Base mainnet. Potoo decides from real prices, and moves test tokens.</p>
      <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
        <List title="Real" rows={real} />
        {test ? <List title="Test" rows={test} /> : (
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-medium">Test</h3>
            <p className="mt-2 text-[15px] text-muted">The vaults, the pool and the test tokens will live on Base Sepolia. They are not deployed yet, so there is nothing to link to.</p>
          </div>
        )}
      </div>
    </section>
  )
}

function List({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h3 className="font-medium">{title}</h3>
      <ul className="mt-2 divide-y divide-border">
        {rows.map(([name, note, href]) => (
          <li key={name} className="py-3 text-[15px]">
            <ExternalLink href={href}>{name}</ExternalLink>
            <p className="text-muted">{note}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
