CREATE TABLE "recipe" (
	"id" serial PRIMARY KEY NOT NULL,
	"titolo" text NOT NULL,
	"portata" text NOT NULL,
	"porzioni_riferimento" integer NOT NULL,
	"tempo_preparazione_min" integer,
	"tempo_cottura_min" integer,
	"note" text,
	"preferito" boolean DEFAULT false NOT NULL,
	"origine" text DEFAULT 'manuale' NOT NULL,
	"link_origine" text,
	"ricetta_di_partenza_id" integer,
	"creata_il" timestamp with time zone DEFAULT now() NOT NULL,
	"modificata_il" timestamp with time zone DEFAULT now() NOT NULL,
	"aperta_il" timestamp with time zone,
	CONSTRAINT "recipe_portata_ammessa" CHECK ("recipe"."portata" in ('antipasto', 'primo', 'secondo', 'contorno', 'piatto unico', 'dolce', 'lievitati e pane')),
	CONSTRAINT "recipe_origine_ammessa" CHECK ("recipe"."origine" in ('manuale', 'web', 'ia')),
	CONSTRAINT "recipe_porzioni_positive" CHECK ("recipe"."porzioni_riferimento" >= 1)
);
--> statement-breakpoint
CREATE TABLE "recipe_ingredient" (
	"id" serial PRIMARY KEY NOT NULL,
	"recipe_id" integer NOT NULL,
	"posizione" integer NOT NULL,
	"gruppo" text,
	"variant_id" integer NOT NULL,
	"quantita" double precision,
	"unita" text,
	"quantita_testo" text,
	"valore_originale" text,
	"nota" text,
	"facoltativo" boolean DEFAULT false NOT NULL,
	CONSTRAINT "recipe_ingredient_unita_ammessa" CHECK ("recipe_ingredient"."unita" is null or "recipe_ingredient"."unita" in ('g', 'ml', 'cucchiaio', 'cucchiaino', 'pezzo', 'spicchio', 'foglia', 'fetta', 'rametto', 'pizzico')),
	CONSTRAINT "recipe_ingredient_quantita" CHECK (("recipe_ingredient"."quantita" is not null and "recipe_ingredient"."unita" is not null and "recipe_ingredient"."quantita_testo" is null)
        or ("recipe_ingredient"."quantita" is null and "recipe_ingredient"."unita" is null and "recipe_ingredient"."quantita_testo" is not null))
);
--> statement-breakpoint
CREATE TABLE "recipe_step" (
	"id" serial PRIMARY KEY NOT NULL,
	"recipe_id" integer NOT NULL,
	"posizione" integer NOT NULL,
	"testo" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipe_tag" (
	"recipe_id" integer NOT NULL,
	"tag_id" integer NOT NULL,
	CONSTRAINT "recipe_tag_recipe_id_tag_id_pk" PRIMARY KEY("recipe_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "tag" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_ricetta_di_partenza_id_recipe_id_fk" FOREIGN KEY ("ricetta_di_partenza_id") REFERENCES "public"."recipe"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_variant_id_ingredient_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."ingredient_variant"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_step" ADD CONSTRAINT "recipe_step_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_tag" ADD CONSTRAINT "recipe_tag_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_tag" ADD CONSTRAINT "recipe_tag_tag_id_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recipe_aperta_il_idx" ON "recipe" USING btree ("aperta_il");--> statement-breakpoint
CREATE UNIQUE INDEX "recipe_ingredient_posizione_uq" ON "recipe_ingredient" USING btree ("recipe_id","posizione");--> statement-breakpoint
CREATE INDEX "recipe_ingredient_variant_idx" ON "recipe_ingredient" USING btree ("variant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "recipe_step_posizione_uq" ON "recipe_step" USING btree ("recipe_id","posizione");--> statement-breakpoint
CREATE INDEX "recipe_tag_tag_idx" ON "recipe_tag" USING btree ("tag_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tag_nome_uq" ON "tag" USING btree (lower("nome"));