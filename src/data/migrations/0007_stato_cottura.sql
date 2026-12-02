CREATE TABLE "cooking_state" (
	"id" serial PRIMARY KEY NOT NULL,
	"recipe_id" integer NOT NULL,
	"giorno" date NOT NULL,
	"persone" integer NOT NULL,
	"ingredienti_spuntati" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"passaggi_spuntati" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cooking_state" ADD CONSTRAINT "cooking_state_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cooking_state_ricetta_giorno_uq" ON "cooking_state" USING btree ("recipe_id","giorno");--> statement-breakpoint
CREATE INDEX "cooking_state_giorno_idx" ON "cooking_state" USING btree ("giorno");