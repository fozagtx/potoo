"use client"

import { Pause, Play } from "lucide-react"
import { useEffect, useMemo, useState } from "react"

import thursday from "@/data/night-2026-12-11.json"
import weekend from "@/data/night-2026-12-07.json"
import { Choice, SliderField } from "@/components/night/field"
import { PriceChart } from "@/components/night/price-chart"
import { MoveList, ReportSummary, ReportTotals } from "@/components/night/report-view"
import { Button } from "@/components/ui/button"
import { nyClock, percentOfBps, percentOfTicks, usd, usdChange } from "@/lib/format"
import { buildReport } from "@/lib/night/log"
import { momentsOf, recordedFees, tradedUsd, type Recording } from "@/lib/night/recorded"
import { evenSplit, runPotoo, runUnattended } from "@/lib/night/simulate"

const NIGHTS = {
  weekend: { label: "Weekend, 4 to 7 Dec", recording: weekend as Recording, about: "The feed stopped on Friday evening and started again on Sunday evening. The pool never stopped." },
  thursday: { label: "Thursday, 10 to 11 Dec", recording: thursday as Recording, about: "On a weeknight the feed keeps moving, so the pool stays close to it." },
}
type Night = keyof typeof NIGHTS
const PLAY_SECONDS = 14

/** Plays a recorded night from Base mainnet through the same rules the worker runs. */
export function ReplayPlayer() {
  const [night, setNight] = useState<Night>("weekend")
  const [maxDriftBps, setDrift] = useState(150)
  const [maxWidth, setWidth] = useState(800)
  const [money, setMoney] = useState(1000)
  const [shown, setShown] = useState<number | null>(null) // null is the whole night
  const [playing, setPlaying] = useState(false)
  const { recording, about } = NIGHTS[night]

  const { entries, alone } = useMemo(() => {
    const moments = momentsOf(recording)
    const start = evenSplit(money, moments[0].poolPrice)
    const fees = recordedFees(recording)
    return { entries: runPotoo(moments, { capUsd: money, maxWidth, maxDriftBps }, start, fees), alone: runUnattended(moments, 100, money, start, fees) }
  }, [recording, money, maxWidth, maxDriftBps])
  const count = Math.min(shown ?? entries.length, entries.length)
  const sofar = entries.slice(0, count)
  const report = buildReport(sofar)!
  const aloneReport = buildReport(alone.slice(0, count))!
  const traded = tradedUsd(recording)

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => {
      setShown((n) => Math.min((n ?? 1) + Math.ceil(entries.length / (PLAY_SECONDS * 20)), entries.length))
    }, 50)
    return () => clearInterval(timer)
  }, [playing, entries.length])
  const finished = count === entries.length
  const running = playing && !finished

  return (
    <div className="flex flex-col gap-6">
      <Choice label="Which night" value={night} options={Object.entries(NIGHTS).map(([value, n]) => ({ value: value as Night, label: n.label }))} onChange={(v) => { setNight(v); setShown(null); setPlaying(false) }} />
      <p className="max-w-2xl text-[17px] text-muted">{about}</p>

      <PriceChart entries={entries} shown={count} open={recording.open} />

      <div className="flex items-center gap-4">
        <Button
          onClick={() => {
            if (finished) setShown(1)
            setPlaying(!running)
          }}
          className="w-28"
        >
          {running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          {running ? "Pause" : "Play"}
        </Button>
        <input
          type="range" min={1} max={entries.length} value={count} aria-label="Time of night" aria-valuetext={nyClock(sofar[count - 1].at)}
          onChange={(e) => { setPlaying(false); setShown(Number(e.target.value)) }}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-ink"
        />
        <span className="w-28 text-right whitespace-nowrap text-[15px] tabular-nums">{nyClock(sofar[count - 1].at)}</span>
      </div>

      <div className="grid gap-x-8 gap-y-5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-3 sm:p-6">
        <SliderField label="Max drift" value={maxDriftBps} display={percentOfBps(maxDriftBps)} min={10} max={500} step={5} onChange={setDrift} hint="Further than this and Potoo leaves." />
        <SliderField label="Max width" value={maxWidth} display={percentOfTicks(maxWidth)} min={100} max={2000} step={20} onChange={setWidth} hint="The widest range it may use." />
        <SliderField label="Money" value={money} display={usd(money)} min={100} max={5000} step={100} onChange={setMoney} hint="Half in stock, half in dollars." />
      </div>

      <section aria-labelledby="totals" className="flex flex-col gap-4">
        <h2 id="totals" className="text-xl font-semibold tracking-tight">{finished ? "How it ended" : "So far"}</h2>
        <ReportTotals report={report} />
        <p className="text-[17px]">
          The same money in a 2% range, opened at the close and left alone: <span className="font-medium tabular-nums">{usdChange(aloneReport.netUsd)}</span> overall,
          with {usdChange(aloneReport.feesUsd)} in fees and {usdChange(aloneReport.priceUsd)} from price moves.
        </p>
        <p className="max-w-3xl text-sm text-muted">
          What the rules would have done, not real Potoo trades. The whole pool traded {usd(traded)} in this time, which paid {usd(traded * (recording.fee / 1e6))} in fees to everyone in it.
          Potoo&apos;s share is worked out from each real trade, as if its money had been there too. Network costs are left out.
        </p>
      </section>
      <section aria-labelledby="moves" className="flex flex-col gap-4">
        <h2 id="moves" className="text-xl font-semibold tracking-tight">Every move</h2>
        <ReportSummary report={report} />
        <MoveList moves={report.moves} />
      </section>
      <p className="text-sm text-muted">
        Recorded from Base mainnet, blocks {recording.fromBlock.toLocaleString("en-US")} to {recording.toBlock.toLocaleString("en-US")}:{" "}
        <a className="underline underline-offset-4" href={`https://basescan.org/address/${recording.pool}`} target="_blank" rel="noreferrer">the Aerodrome pool</a> and{" "}
        <a className="underline underline-offset-4" href={`https://basescan.org/address/${recording.feed}`} target="_blank" rel="noreferrer">the Chainlink feed</a>. Times are New York time.
      </p>
    </div>
  )
}
