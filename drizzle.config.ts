import { defineConfig } from "drizzle-kit"

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  // Neon's direct host is the pooled host without "-pooler"; migrations need the direct one.
  dbCredentials: { url: (process.env.DATABASE_URL ?? "").replace("-pooler.", ".") },
})
