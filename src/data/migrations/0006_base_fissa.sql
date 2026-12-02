CREATE TABLE "pantry_staple" (
	"id" serial PRIMARY KEY NOT NULL,
	"variant_id" integer NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pantry_staple" ADD CONSTRAINT "pantry_staple_variant_id_ingredient_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."ingredient_variant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "pantry_staple_variant_uq" ON "pantry_staple" USING btree ("variant_id");--> statement-breakpoint
-- Proposta iniziale della base fissa [D92], approvata dall'utente il 2026-12-02; si modifica da Impostazioni.
INSERT INTO "pantry_staple" ("variant_id")
SELECT v."id" FROM "ingredient_variant" v
WHERE v."nome" IN ('olio extravergine di oliva', 'olio di semi', 'sale', 'pepe nero', 'aglio', 'cipolla', 'farina 00', 'zucchero', 'pasta', 'riso', 'aceto', 'dado vegetale', 'passata di pomodoro', 'pangrattato', 'origano')
ON CONFLICT DO NOTHING;
