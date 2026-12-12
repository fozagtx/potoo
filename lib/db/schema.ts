import { bigint, jsonb, pgTable, primaryKey, text } from "drizzle-orm/pg-core"

import type { LogEntry } from "../night/log"

/** One row per vault and five minute tick. The key is what stops the same tick running twice. */
export const ticks = pgTable(
  "ticks",
  {
    vault: text().notNull(),
    tick: bigint({ mode: "number" }).notNull(),
    entry: jsonb().$type<LogEntry>(),
  },
  (t) => [primaryKey({ columns: [t.vault, t.tick] })],
)

/** Written explanations for one vault and one night, named by the closing time. */
export const reports = pgTable(
  "reports",
  {
    vault: text().notNull(),
    night: bigint({ mode: "number" }).notNull(),
    text: jsonb().$type<ReportText>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.vault, t.night] })],
)

export const locks = pgTable("locks", {
  name: text().primaryKey(),
  holder: text().notNull(),
  expiresAt: bigint({ mode: "number" }).notNull(),
})

/** The worker's last sign of life. One row. */
export const heartbeat = pgTable("heartbeat", {
  name: text().primaryKey(),
  at: bigint({ mode: "number" }).notNull(),
  note: text().notNull(),
})

/** Words only. Numbers are always added from the log when the report is shown. */
export type ReportText = { summary: string; moves: { at: number; text: string }[]; writtenBy: string }
