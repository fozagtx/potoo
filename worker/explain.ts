import type { ReportText } from "../lib/db/schema"
import type { Report } from "../lib/night/log"
import { templateText } from "../lib/night/words"

type Fetch = (url: string, init: RequestInit) => Promise<Response>
type Env = { SERV_API_KEY?: string; BANKR_API_KEY?: string; ANTHROPIC_API_KEY?: string }

/** All three accept the same request. OpenServ comes first (docs.openserv.ai/serv-reasoning/api), then Bankr's gateway. */
function provider(env: Env) {
  if (env.SERV_API_KEY) return { url: "https://inference-api.openserv.ai/v1/messages", key: env.SERV_API_KEY, model: "claude-sonnet-5.5", name: "OpenServ SERV Reasoning API" }
  if (env.BANKR_API_KEY) return { url: "https://llm.bankr.bot/v1/messages", key: env.BANKR_API_KEY, model: "claude-sonnet-5.5", name: "Bankr LLM Gateway" }
  if (env.ANTHROPIC_API_KEY) return { url: "https://api.anthropic.com/v1/messages", key: env.ANTHROPIC_API_KEY, model: "claude-sonnet-5-5", name: "Anthropic API" }
  return null
}

const PROMPT = `You explain what Potoo, an automated tool, did with someone's liquidity position in a stock token pool overnight.
You get a JSON list of moves. Write for someone who is not a trader.
Reply with one JSON object and nothing else. It must have both of these fields:
{"summary": "the whole night in one or two sentences", "moves": ["what happened in the first move and why", "the same for the second move"]}
"moves" has exactly one string per move, in the same order. Never reply with a list on its own.
Rules: one or two short sentences each. Plain words. Call the tool Potoo and a range a price range. No digits, amounts, prices or times anywhere, because the page shows those from its own records.
Do not add facts that are not in the list. Do not give advice or say the result was good. If a move failed, say so. No dashes.`

/** A model writes only the words. If it adds a number, drops a move or fails, the plain templates are used instead. */
export async function writeReport(report: Report, env: Env = process.env as Env, request: Fetch = fetch): Promise<ReportText> {
  const fallback = templateText(report)
  const service = provider(env)
  if (!service || report.moves.length === 0) return fallback
  // A bad answer is usually a one-off, so ask once more before giving up.
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await request(service.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-Key": service.key, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({
          model: service.model,
          max_tokens: 2000,
          system: PROMPT,
          messages: [{ role: "user", content: JSON.stringify(report.moves.map((m) => ({ rule: m.state, action: m.action, status: m.status, reason: m.reason.replace(/\bfeed( price)?\b/g, "official price") }))) }],
        }),
        signal: AbortSignal.timeout(60_000),
      })
      if (!response.ok) throw new Error(`${service.name} answered ${response.status}`)
      const body = (await response.json()) as { content: { type: string; text?: string }[]; stop_reason?: string }
      const text = body.content.find((c) => c.type === "text")?.text
      if (!text) throw new Error(`${service.name} sent no text (${body.stop_reason})`)
      const written = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as { summary: unknown; moves: unknown }
      if (!Array.isArray(written.moves) || written.moves.length !== report.moves.length) throw new Error("The model did not explain every move")
      const all = [written.summary, ...written.moves]
      if (!all.every((s): s is string => typeof s === "string" && s.length > 0 && s.length < 600)) throw new Error("The model sent something other than text")
      if (all.some((s) => /[\d$%–—]/.test(s))) throw new Error("The model wrote a number, so its text was not used")
      return { summary: all[0], moves: report.moves.map((m, i) => ({ at: m.at, text: all[i + 1] })), writtenBy: service.name }
    } catch (error) {
      console.error(`Report attempt ${attempt} failed:`, error instanceof Error ? error.message : error)
    }
  }
  return fallback
}
