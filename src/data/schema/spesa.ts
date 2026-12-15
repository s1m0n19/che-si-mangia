/**
 * Lista della spesa (fase 8, D101): una sola lista, uguale su tutti i dispositivi. Una riga per
 * variante e unità (quantità sommate) o per quantità a testo; da dove arriva ogni quantità in `provenienze`.
 */
import { relations, sql } from "drizzle-orm";
import { boolean, check, doublePrecision, index, integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import type { Provenienza } from "../../domain/spesa";
import { UNITA } from "../../domain/ricetta";
import { ingredientVariant } from "./ingredienti";

const valoriAmmessi = (valori: readonly string[]) => sql.raw(valori.map((v) => `'${v.replace(/'/g, "''")}'`).join(", "));

export const shoppingItem = pgTable(
  "shopping_item",
  {
    id: serial().primaryKey(),
    variantId: integer()
      .notNull()
      .references(() => ingredientVariant.id, { onDelete: "cascade" }),
    quantita: doublePrecision(),
    unita: text(),
    quantitaTesto: text(),
    provenienze: jsonb().$type<Provenienza[]>().notNull().default(sql`'[]'::jsonb`),
    spuntata: boolean().notNull().default(false),
    creatoIl: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("shopping_item_variant_idx").on(t.variantId),
    check("shopping_item_unita_ammessa", sql`${t.unita} is null or ${t.unita} in (${valoriAmmessi(UNITA)})`),
    check(
      "shopping_item_quantita",
      sql`(${t.quantita} is not null and ${t.unita} is not null and ${t.quantitaTesto} is null)
        or (${t.quantita} is null and ${t.unita} is null and ${t.quantitaTesto} is not null)`,
    ),
  ],
);

export const shoppingItemRelations = relations(shoppingItem, ({ one }) => ({
  variante: one(ingredientVariant, { fields: [shoppingItem.variantId], references: [ingredientVariant.id] }),
}));
