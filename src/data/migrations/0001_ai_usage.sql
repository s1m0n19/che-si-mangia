CREATE TABLE "ai_usage" (
	"id" serial PRIMARY KEY NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"compito" text NOT NULL,
	"fornitore" text NOT NULL,
	"modello" text NOT NULL,
	"tentativo" integer NOT NULL,
	"esito" text NOT NULL,
	"token_ingresso" integer NOT NULL,
	"token_ingresso_cache" integer NOT NULL,
	"token_uscita" integer NOT NULL,
	"costo_usd" numeric(12, 6),
	"durata_ms" integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ai_usage_creato_il_idx" ON "ai_usage" USING btree ("creato_il");