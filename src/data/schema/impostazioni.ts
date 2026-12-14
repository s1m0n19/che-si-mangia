/**
 * Impostazioni e stato (ARCHITETTURA §3.3).
 */
import { relations, sql } from "drizzle-orm";
import { check, date, index, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { ingredientVariant } from "./ingredienti";
import { recipe } from "./ricette";

/**
 * Base fissa [D37, D92]: ciò che in casa c'è sempre. Solo varianti: la variante generica
 * vale per tutta la famiglia. Se la variante viene eliminata, esce dalla base.
 */
export const pantryStaple = pgTable(
  "pantry_staple",
  {
    id: serial().primaryKey(),
    variantId: integer()
      .notNull()
      .references(() => ingredientVariant.id, { onDelete: "cascade" }),
    creatoIl: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("pantry_staple_variant_uq").on(t.variantId)],
);

export const pantryStapleRelations = relations(pantryStaple, ({ one }) => ({
  variante: one(ingredientVariant, { fields: [pantryStaple.variantId], references: [ingredientVariant.id] }),
}));

/**
 * Stato di cottura del giorno [D31, RF-45]: persone e spunte (per posizione) di una ricetta in modalità cucina.
 * Una riga per ricetta e giorno (fuso di Roma); le righe dei giorni passati non contano e si puliscono.
 */
export const cookingState = pgTable(
  "cooking_state",
  {
    id: serial().primaryKey(),
    recipeId: integer()
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    giorno: date({ mode: "string" }).notNull(),
    persone: integer().notNull(),
    ingredientiSpuntati: integer().array().notNull().default(sql`'{}'::integer[]`),
    passaggiSpuntati: integer().array().notNull().default(sql`'{}'::integer[]`),
    aggiornatoIl: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("cooking_state_ricetta_giorno_uq").on(t.recipeId, t.giorno), index("cooking_state_giorno_idx").on(t.giorno)],
);

export const cookingStateRelations = relations(cookingState, ({ one }) => ({
  ricetta: one(recipe, { fields: [cookingState.recipeId], references: [recipe.id] }),
}));

/**
 * Impostazioni a riga unica (ARCHITETTURA §3.3): testo sullo stile di cucina per l'IA [D35, RF-61]
 * e tetto di spesa mensile in euro [D59, D99], data dell'ultimo export completo. La riga ha sempre id 1.
 */
export const settings = pgTable(
  "settings",
  {
    id: integer().primaryKey().default(1),
    stileCucina: text().notNull().default(""),
    tettoEur: integer().notNull().default(3),
    ultimoExportIl: timestamp({ withTimezone: true }), // promemoria della copia di sicurezza [RF-73]
    aggiornatoIl: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("settings_riga_unica", sql`${t.id} = 1`), check("settings_tetto", sql`${t.tettoEur} between 0 and 20`)],
);
