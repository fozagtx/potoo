import { mkdirSync, readFileSync, renameSync, rmdirSync, statSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"

import { and, asc, desc, eq, gte, isNotNull, lte, or, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import type { LogEntry } from "../night/log"
import { heartbeat, locks, reports, ticks, type ReportText } from "./schema"

export type Heartbeat = { at: number; note: string }

export interface Store {
  /** True for the first caller only, so a vault's tick can never run twice. */
  claim(vault: string, tick: number): Promise<boolean>
  finish(vault: string, tick: number, entry: LogEntry): Promise<void>
  entries(vault: string, from: number, to: number): Promise<LogEntry[]>
  latest(vault: string): Promise<LogEntry | null>
  lastDriftPull(vault: string): Promise<number | null>
  /** Takes or renews a lock. False when someone else holds it. */
  lock(name: string, holder: string, seconds: number): Promise<boolean>
  unlock(name: string, holder: string): Promise<void>
  beat(note: string): Promise<void>
  lastBeat(): Promise<Heartbeat | null>
  saveReport(vault: string, night: number, text: ReportText): Promise<void>
  report(vault: string, night: number): Promise<ReportText | null>
  close(): Promise<void>
}

const nowSeconds = () => Math.floor(Date.now() / 1000)
const isDriftPull = (e: LogEntry) => e.state === "drift" && e.action === "close" && e.status === "done"

export function postgresStore(url: string): Store {
  const client = postgres(url, { prepare: false, max: 4 })
  const db = drizzle(client)
  const entriesWhere = (vault: string) => and(eq(ticks.vault, vault), isNotNull(ticks.entry))
  return {
    async claim(vault, tick) {
      return (await db.insert(ticks).values({ vault, tick }).onConflictDoNothing().returning({ tick: ticks.tick })).length === 1
    },
    async finish(vault, tick, entry) {
      await db.update(ticks).set({ entry }).where(and(eq(ticks.vault, vault), eq(ticks.tick, tick)))
    },
    async entries(vault, from, to) {
      const rows = await db.select().from(ticks).where(and(entriesWhere(vault), gte(ticks.tick, from), lte(ticks.tick, to))).orderBy(asc(ticks.tick))
      return rows.map((r) => r.entry!)
    },
    async latest(vault) {
      const [row] = await db.select().from(ticks).where(entriesWhere(vault)).orderBy(desc(ticks.tick)).limit(1)
      return row?.entry ?? null
    },
    async lastDriftPull(vault) {
      const isPull = sql`${ticks.entry}->>'state' = 'drift' and ${ticks.entry}->>'action' = 'close' and ${ticks.entry}->>'status' = 'done'`
      const [row] = await db.select().from(ticks).where(and(entriesWhere(vault), isPull)).orderBy(desc(ticks.tick)).limit(1)
      return row?.entry?.at ?? null
    },
    async lock(name, holder, seconds) {
      const now = nowSeconds()
      const row = { name, holder, expiresAt: now + seconds }
      const taken = await db.insert(locks).values(row)
        .onConflictDoUpdate({ target: locks.name, set: row, setWhere: or(eq(locks.holder, holder), lte(locks.expiresAt, now)) })
        .returning({ name: locks.name })
      return taken.length === 1
    },
    async unlock(name, holder) {
      await db.delete(locks).where(and(eq(locks.name, name), eq(locks.holder, holder)))
    },
    async beat(note) {
      const row = { name: "worker", at: nowSeconds(), note }
      await db.insert(heartbeat).values(row).onConflictDoUpdate({ target: heartbeat.name, set: row })
    },
    async lastBeat() {
      const [row] = await db.select().from(heartbeat).limit(1)
      return row ? { at: row.at, note: row.note } : null
    },
    async saveReport(vault, night, text) {
      await db.insert(reports).values({ vault, night, text }).onConflictDoNothing()
    },
    async report(vault, night) {
      const [row] = await db.select().from(reports).where(and(eq(reports.vault, vault), eq(reports.night, night)))
      return row?.text ?? null
    },
    close: () => client.end(),
  }
}

type FileData = {
  ticks: Record<string, Record<string, LogEntry | null>>
  reports: Record<string, ReportText>
  locks: Record<string, { holder: string; expiresAt: number }>
  heartbeat: Heartbeat | null
}

/** One JSON file, for development on one machine. A folder acts as the mutex, because making one is atomic. */
export function fileStore(path: string): Store {
  const read = (): FileData => {
    try {
      return JSON.parse(readFileSync(path, "utf8"))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
      return { ticks: {}, reports: {}, locks: {}, heartbeat: null }
    }
  }
  async function change<T>(fn: (data: FileData) => T): Promise<T> {
    const mutex = `${path}.lock`
    mkdirSync(dirname(path), { recursive: true })
    for (;;) {
      try {
        mkdirSync(mutex)
        break
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error
        const age = Date.now() - (statSync(mutex, { throwIfNoEntry: false })?.mtimeMs ?? Date.now())
        if (age > 10_000) rmdirSync(mutex) // left behind by a crash; this file is only ever held for a moment
        await new Promise((r) => setTimeout(r, 10))
      }
    }
    try {
      const data = read()
      const result = fn(data)
      writeFileSync(`${path}.tmp`, JSON.stringify(data))
      renameSync(`${path}.tmp`, path)
      return result
    } finally {
      rmdirSync(mutex)
    }
  }
  const sorted = (vault: string) =>
    Object.entries(read().ticks[vault] ?? {}).sort(([a], [b]) => Number(a) - Number(b)).flatMap(([tick, entry]) => (entry ? [{ tick: Number(tick), entry }] : []))

  return {
    claim: (vault, tick) => change((d) => {
      const own = (d.ticks[vault] ??= {})
      if (tick in own) return false
      own[tick] = null
      return true
    }),
    finish: (vault, tick, entry) => change((d) => void ((d.ticks[vault] ??= {})[tick] = entry)),
    entries: async (vault, from, to) => sorted(vault).filter((r) => r.tick >= from && r.tick <= to).map((r) => r.entry),
    latest: async (vault) => sorted(vault).at(-1)?.entry ?? null,
    lastDriftPull: async (vault) => sorted(vault).map((r) => r.entry).findLast(isDriftPull)?.at ?? null,
    lock: (name, holder, seconds) => change((d) => {
      const held = d.locks[name]
      if (held && held.holder !== holder && held.expiresAt > nowSeconds()) return false
      d.locks[name] = { holder, expiresAt: nowSeconds() + seconds }
      return true
    }),
    unlock: (name, holder) => change((d) => {
      if (d.locks[name]?.holder === holder) delete d.locks[name]
    }),
    beat: (note) => change((d) => void (d.heartbeat = { at: nowSeconds(), note })),
    lastBeat: async () => read().heartbeat,
    saveReport: (vault, night, text) => change((d) => void (d.reports[`${vault}:${night}`] ??= text)),
    report: async (vault, night) => read().reports[`${vault}:${night}`] ?? null,
    close: async () => {},
  }
}

let shared: Store | undefined
/** Postgres when DATABASE_URL is set, otherwise a local file. Vault addresses are stored in lower case. */
export function getStore(): Store {
  return (shared ??= process.env.DATABASE_URL ? postgresStore(process.env.DATABASE_URL) : fileStore(process.env.STORE_FILE ?? ".data/store.json"))
}
