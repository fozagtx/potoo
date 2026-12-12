CREATE TABLE "heartbeat" (
	"name" text PRIMARY KEY NOT NULL,
	"at" bigint NOT NULL,
	"note" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "locks" (
	"name" text PRIMARY KEY NOT NULL,
	"holder" text NOT NULL,
	"expiresAt" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"vault" text NOT NULL,
	"night" bigint NOT NULL,
	"text" jsonb NOT NULL,
	CONSTRAINT "reports_vault_night_pk" PRIMARY KEY("vault","night")
);
--> statement-breakpoint
CREATE TABLE "ticks" (
	"vault" text NOT NULL,
	"tick" bigint NOT NULL,
	"entry" jsonb,
	CONSTRAINT "ticks_vault_tick_pk" PRIMARY KEY("vault","tick")
);
