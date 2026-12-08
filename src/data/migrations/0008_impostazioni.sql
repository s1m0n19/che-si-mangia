CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"stile_cucina" text DEFAULT '' NOT NULL,
	"tetto_eur" integer DEFAULT 3 NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_riga_unica" CHECK ("settings"."id" = 1),
	CONSTRAINT "settings_tetto" CHECK ("settings"."tetto_eur" between 0 and 20)
);
--> statement-breakpoint
INSERT INTO "settings" ("id") VALUES (1) ON CONFLICT DO NOTHING;
