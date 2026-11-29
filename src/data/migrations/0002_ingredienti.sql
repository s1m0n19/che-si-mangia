CREATE TABLE "ingredient_family" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"categoria" text NOT NULL,
	"glutine" boolean NOT NULL,
	"lattosio" boolean NOT NULL,
	"carne_pesce" boolean NOT NULL,
	"origine_animale" boolean NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ingredient_synonym" (
	"id" serial PRIMARY KEY NOT NULL,
	"variant_id" integer,
	"family_id" integer,
	"testo" text NOT NULL,
	CONSTRAINT "ingredient_synonym_un_solo_legame" CHECK (("ingredient_synonym"."variant_id" is null) <> ("ingredient_synonym"."family_id" is null))
);
--> statement-breakpoint
CREATE TABLE "ingredient_variant" (
	"id" serial PRIMARY KEY NOT NULL,
	"family_id" integer NOT NULL,
	"nome" text NOT NULL,
	"glutine" boolean,
	"lattosio" boolean,
	"carne_pesce" boolean,
	"origine_animale" boolean,
	"contatore_uso" integer DEFAULT 0 NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ingredient_synonym" ADD CONSTRAINT "ingredient_synonym_variant_id_ingredient_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."ingredient_variant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingredient_synonym" ADD CONSTRAINT "ingredient_synonym_family_id_ingredient_family_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."ingredient_family"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingredient_variant" ADD CONSTRAINT "ingredient_variant_family_id_ingredient_family_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."ingredient_family"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ingredient_family_nome_uq" ON "ingredient_family" USING btree (lower("nome"));--> statement-breakpoint
CREATE UNIQUE INDEX "ingredient_synonym_testo_uq" ON "ingredient_synonym" USING btree (lower("testo"));--> statement-breakpoint
CREATE UNIQUE INDEX "ingredient_variant_nome_uq" ON "ingredient_variant" USING btree (lower("nome"));--> statement-breakpoint
CREATE INDEX "ingredient_variant_family_idx" ON "ingredient_variant" USING btree ("family_id");