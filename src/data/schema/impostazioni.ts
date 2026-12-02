/**
 * Impostazioni e stato (ARCHITETTURA §3.3).
 */
import { relations } from "drizzle-orm";
import { integer, pgTable, serial, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { ingredientVariant } from "./ingredienti";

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
