"use client"

import { useMemo, useState } from "react"

import weekend from "@/data/night-2026-12-07.json"
import { Choice, SliderField } from "@/components/night/field"
import { PriceChart } from "@/components/night/price-chart"
import { percentOfBps, percentOfTicks, usd, usdChange } from "@/lib/format"
import { runDrill, type Path } from "@/lib/night/drill"
import { averageLiquidity, momentsOf, tradedUsd, type Recording } from "@/lib/night/recorded"

const recording = weekend as Recording
const HOURS = (recording.end - recording.close) / 3600
const HOURLY_VOLUME = tradedUsd(recording) / HOURS
const PRICE = momentsOf(recording)[0].poolPrice

/** A pretend weekend: the same money left alone, and looked after by the real rules. */
export function GapDrill() {
  const [gapPercent, setGap] = useState(-6)
  const [path, setPath] = useState<Path>("slow")
  const [maxDriftBps, setDrift] = useState(150)
  const [maxWidth, setWidth] = useState(800)
  const usdIn = 1000

  const result = useMemo(
    () => runDrill({
      friday: recording.close, price: PRICE, gapPercent, path, usd: usdIn, limits: { capUsd: usdIn, maxWidth, maxDriftBps },
      hourlyVolume: HOURLY_VOLUME, poolLiquidity: averageLiquidity(recording), feeRate: recording.fee / 1e6,
    }),
    [gapPercent, path, maxDriftBps, maxWidth],
  )
  const { potooReport: potoo, aloneReport: alone } = result
  const difference = potoo.netUsd - alone.netUsd
  const verdict =
    Math.abs(difference) < 0.01 ? "It made no difference this time."
    : difference > 0 ? `Potoo ends ${usd(difference)} ahead of leaving it alone.`
    : `Potoo ends ${usd(-difference)} behind leaving it alone.`
  const rows = [
    ["Fees earned", potoo.feesUsd, alone.feesUsd],
    ["Price moves", potoo.priceUsd, alone.priceUsd],
    ["Against just holding", potoo.netUsd, alone.netUsd],
  ] as const

  return (
    <div className="flex flex-col gap-6">
      <p className="w-fit rounded-full bg-main px-4 py-1.5 text-[15px] font-medium">Simulation. Not a real weekend.</p>
      <div className="grid gap-x-8 gap-y-6 rounded-2xl border border-border bg-card p-5 sm:p-6 lg:grid-cols-2">
        <SliderField label="Monday's gap" value={gapPercent} display={`${gapPercent > 0 ? "+" : ""}${gapPercent}%`} min={-15} max={15} step={0.5} onChange={setGap} hint={path === "return" ? "How far the price wanders before it comes back." : "Where the stock opens, compared with Friday's close."} />
        <Choice
          label="How the price gets there" value={path} onChange={setPath}
          options={[{ value: "slow", label: "Slowly, all weekend" }, { value: "sudden", label: "All at once, at the open" }, { value: "return", label: "Away, then back" }]}
        />
        <SliderField label="Max drift" value={maxDriftBps} display={percentOfBps(maxDriftBps)} min={25} max={500} step={25} onChange={setDrift} />
        <SliderField label="Max width" value={maxWidth} display={percentOfTicks(maxWidth)} min={100} max={2000} step={20} onChange={setWidth} />
      </div>

      <section aria-labelledby="result" aria-live="polite" className="flex flex-col gap-4">
        <h2 id="result" className="text-3xl font-semibold">{verdict}</h2>
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full text-left tabular-nums">
            <thead className="border-b border-border text-sm text-muted">
              <tr className="*:px-4 *:py-3 *:font-normal sm:*:px-6">
                <th scope="col">{usd(usdIn)} at Friday&apos;s close</th>
                <th scope="col" className="text-right">Potoo</th>
                <th scope="col" className="text-right">Left alone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(([label, a, b]) => (
                <tr key={label} className="*:px-4 *:py-4 last:font-medium sm:*:px-6">
                  <th scope="row" className={label === "Against just holding" ? "font-medium" : "font-normal"}>{label}</th>
                  <td className="text-right">{usdChange(a)}</td>
                  <td className="text-right">{usdChange(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <PriceChart entries={result.potoo} open={result.moments[result.moments.length - 1].now} />

      <p className="max-w-3xl text-sm text-muted">
        &quot;Left alone&quot; is the same money in a 2% wide range set at Friday&apos;s close and never touched. Both sides use the real maths of a concentrated pool, and Potoo runs its real rules.
        We assume the pool trades {usd(HOURLY_VOLUME)} an hour, the average over the recorded weekend of 4 to 7 December, and that the feed stays still until Monday&apos;s open. Network costs are left out.
      </p>
    </div>
  )
}
