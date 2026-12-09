CREATE TABLE "ai_idea" (
	"id" serial PRIMARY KEY NOT NULL,
	"creata_il" timestamp with time zone DEFAULT now() NOT NULL,
	"parametri" jsonb NOT NULL,
	"idee" jsonb NOT NULL,
	"ricette" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ai_idea_creata_il_idx" ON "ai_idea" USING btree ("creata_il");