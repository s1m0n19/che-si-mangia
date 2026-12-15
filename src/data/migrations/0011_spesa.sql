CREATE TABLE "shopping_item" (
	"id" serial PRIMARY KEY NOT NULL,
	"variant_id" integer NOT NULL,
	"quantita" double precision,
	"unita" text,
	"quantita_testo" text,
	"provenienze" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"spuntata" boolean DEFAULT false NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shopping_item_unita_ammessa" CHECK ("shopping_item"."unita" is null or "shopping_item"."unita" in ('g', 'ml', 'cucchiaio', 'cucchiaino', 'pezzo', 'spicchio', 'foglia', 'fetta', 'rametto', 'pizzico')),
	CONSTRAINT "shopping_item_quantita" CHECK (("shopping_item"."quantita" is not null and "shopping_item"."unita" is not null and "shopping_item"."quantita_testo" is null)
        or ("shopping_item"."quantita" is null and "shopping_item"."unita" is null and "shopping_item"."quantita_testo" is not null))
);
--> statement-breakpoint
ALTER TABLE "shopping_item" ADD CONSTRAINT "shopping_item_variant_id_ingredient_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."ingredient_variant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "shopping_item_variant_idx" ON "shopping_item" USING btree ("variant_id");