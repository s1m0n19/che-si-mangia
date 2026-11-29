/**
 * Ingredienti: famiglie, varianti, sinonimi (ARCHITETTURA §3.2, SPEC §8.3).
 * Le proprietà della variante sono nullabili: null = eredita dalla famiglia [D34].
 */
import { relations, sql } from "drizzle-orm";
import { boolean, check, index, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

const creato = () => timestamp({ withTimezone: true }).notNull().defaultNow();

export const ingredientFamily = pgTable(
  "ingredient_family",
  {
    id: serial().primaryKey(),
    nome: text().notNull(),
    categoria: text().notNull(),
    glutine: boolean().notNull(),
    lattosio: boolean().notNull(),
    carnePesce: boolean().notNull(),
    origineAnimale: boolean().notNull(),
    creatoIl: creato(),
  },
  (t) => [uniqueIndex("ingredient_family_nome_uq").on(sql`lower(${t.nome})`)],
);

export const ingredientVariant = pgTable(
  "ingredient_variant",
  {
    id: serial().primaryKey(),
    familyId: integer()
      .notNull()
      .references(() => ingredientFamily.id, { onDelete: "restrict" }),
    nome: text().notNull(),
    glutine: boolean(),
    lattosio: boolean(),
    carnePesce: boolean(),
    origineAnimale: boolean(),
    contatoreUso: integer().notNull().default(0), // ordinamento dell'autocompletamento [D38]
    creatoIl: creato(),
  },
  (t) => [
    uniqueIndex("ingredient_variant_nome_uq").on(sql`lower(${t.nome})`),
    index("ingredient_variant_family_idx").on(t.familyId),
  ],
);

export const ingredientSynonym = pgTable(
  "ingredient_synonym",
  {
    id: serial().primaryKey(),
    variantId: integer().references(() => ingredientVariant.id, { onDelete: "cascade" }),
    familyId: integer().references(() => ingredientFamily.id, { onDelete: "cascade" }),
    testo: text().notNull(),
  },
  (t) => [
    uniqueIndex("ingredient_synonym_testo_uq").on(sql`lower(${t.testo})`),
    // Un sinonimo appartiene a una variante OPPURE a una famiglia [D69].
    check("ingredient_synonym_un_solo_legame", sql`(${t.variantId} is null) <> (${t.familyId} is null)`),
  ],
);

export const ingredientFamilyRelations = relations(ingredientFamily, ({ many }) => ({
  varianti: many(ingredientVariant),
  sinonimi: many(ingredientSynonym),
}));

export const ingredientVariantRelations = relations(ingredientVariant, ({ one, many }) => ({
  famiglia: one(ingredientFamily, { fields: [ingredientVariant.familyId], references: [ingredientFamily.id] }),
  sinonimi: many(ingredientSynonym),
}));

export const ingredientSynonymRelations = relations(ingredientSynonym, ({ one }) => ({
  variante: one(ingredientVariant, { fields: [ingredientSynonym.variantId], references: [ingredientVariant.id] }),
  famiglia: one(ingredientFamily, { fields: [ingredientSynonym.familyId], references: [ingredientFamily.id] }),
}));
