"use client"

import Link from "next/link"
import { useState } from "react"

import { Notice } from "@/components/night/notice"
import { PriceChart } from "@/components/night/price-chart"
import { MoveList, ReportSummary, ReportTotals } from "@/components/night/report-view"
import { Button, buttonVariants } from "@/components/ui/button"
import { WalletGate } from "@/components/wallet/wallet-gate"
import { contracts } from "@/lib/contracts"
import { nyDate } from "@/lib/format"
import { buildReport } from "@/lib/night/log"
import { useNightReport, useVaultAddress } from "@/lib/use-vault"

const ReplayLink = () => <Link href="/app/replay" className={buttonVariants({ variant: "neutral", className: "mt-4" })}>See a replay instead</Link>

export function MorningReport() {
  if (!contracts) {
    return <Notice title="No reports yet">Potoo isn&apos;t on Base Sepolia yet, so it has made no moves. <br /><ReplayLink /></Notice>
  }
  return (
    <WalletGate reason="Connect the wallet that owns your vault to see its report.">
      <Nights />
    </WalletGate>
  )
}

function Nights() {
  const { vault, isError } = useVaultAddress()
  const [at, setAt] = useState<number | null>(null)
  const query = useNightReport(vault, at)
  if (isError) return <Notice title="Your vault can't be read">Try again in a minute.</Notice>
  if (vault === null) return <Notice title="No vault yet"><Link href="/app/rules" className={buttonVariants({ className: "mt-4" })}>Open a vault</Link></Notice>
  if (query.isError) return <Notice title="The log can't be read">Your vault is not affected. Try again in a minute.</Notice>
  if (!query.data) return <p className="text-muted">Reading the log.</p>

  const { night, entries, text, now } = query.data
  const report = buildReport(entries)
  const over = now >= night.open
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl font-semibold">{nyDate(night.close)} to {nyDate(night.open)}</h2>
        <div className="flex gap-2">
          <Button variant="neutral" onClick={() => setAt(night.close - 3600)}>Earlier</Button>
          <Button variant="neutral" disabled={at === null} onClick={() => setAt(night.open + 86_400 * 4 > now ? null : night.open + 7 * 3600)}>Later</Button>
        </div>
      </div>
      {!report ? (
        <Notice title="Nothing in the log for this night">Potoo writes here each time it checks your vault. If your vault was empty or the agent was off, there is nothing to show.<br /><ReplayLink /></Notice>
      ) : (
        <>
          {!over && <p className="text-[17px] text-muted">This night isn&apos;t over. These are the numbers so far.</p>}
          <ReportSummary report={report} text={text} />
          <ReportTotals report={report} />
          {report.failed > 0 && <Notice title={`${report.failed} ${report.failed === 1 ? "move" : "moves"} failed`}>Each one is listed below with what went wrong.</Notice>}
          {entries.length > 1 && <PriceChart entries={entries} open={night.open} />}
          <MoveList moves={report.moves} text={text} />
          <p className="text-sm text-muted">
            {report.checks} {report.checks === 1 ? "check" : "checks"}. Fees and losses are in test tokens, at the pool price of the last check. On this test network the only trades come from Potoo&apos;s own price keeper.{" "}
            {text ? `Explanations: ${text.writtenBy === "template" ? "standard sentences" : `written by a model through the ${text.writtenBy}`}. Numbers: the log.` : "Explanations are standard sentences. Numbers are from the log."}
          </p>
        </>
      )}
    </div>
  )
}
