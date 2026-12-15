/**
 * Ricette: testata, righe ingrediente, passaggi, tag (ARCHITETTURA §3.1, SPEC §8, D82–D85).
 * Portata, unità e origine sono testo con un vincolo sui valori ammessi (presi da domain/),
 * così aggiungere un valore richiede solo una migrazione che aggiorna il vincolo.
 */
import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { ORIGINI } from "../../domain/archivio";
import { ATTREZZI, DIFFICOLTA, PORTATE, UNITA } from "../../domain/ricetta";
import { ingredientVariant } from "./ingredienti";

const istante = () => timestamp({ withTimezone: true });
const valoriAmmessi = (valori: readonly string[]) => sql.raw(valori.map((v) => `'${v.replace(/'/g, "''")}'`).join(", "));

export const recipe = pgTable(
  "recipe",
  {
    id: serial().primaryKey(),
    titolo: text().notNull(),
    portata: text().notNull(),
    porzioniRiferimento: integer().notNull(),
    tempoPreparazioneMin: integer(),
    tempoCotturaMin: integer(),
    difficolta: text(), // fase 9; null = non indicata
    attrezzatura: text().array().notNull().default(sql`'{}'::text[]`), // fase 9: valori di ATTREZZI
    note: text(), // [D85]
    preferito: boolean().notNull().default(false),
    origine: text().notNull().default("manuale"),
    linkOrigine: text(),
    // "Salva come nuova" [RF-14]: la ricetta da cui è nata; resta anche se l'originale viene eliminata.
    ricettaDiPartenzaId: integer().references((): AnyPgColumn => recipe.id, { onDelete: "set null" }),
    creataIl: istante().notNull().defaultNow(),
    modificataIl: istante().notNull().defaultNow(),
    apertaIl: istante(), // "Aperte di recente" (fase 4)
  },
  (t) => [
    check("recipe_portata_ammessa", sql`${t.portata} in (${valoriAmmessi(PORTATE)})`),
    check("recipe_origine_ammessa", sql`${t.origine} in (${valoriAmmessi(ORIGINI)})`),
    check("recipe_porzioni_positive", sql`${t.porzioniRiferimento} >= 1`),
    check("recipe_difficolta_ammessa", sql`${t.difficolta} is null or ${t.difficolta} in (${valoriAmmessi(DIFFICOLTA)})`),
    check("recipe_attrezzatura_ammessa", sql`${t.attrezzatura} <@ array[${valoriAmmessi(ATTREZZI)}]::text[]`),
    index("recipe_aperta_il_idx").on(t.apertaIl),
  ],
);

export const recipeIngredient = pgTable(
  "recipe_ingredient",
  {
    id: serial().primaryKey(),
    recipeId: integer()
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    posizione: integer().notNull(),
    gruppo: text(), // [D83]
    variantId: integer()
      .notNull()
      .references(() => ingredientVariant.id, { onDelete: "restrict" }),
    quantita: doublePrecision(),
    unita: text(), // [D82]
    quantitaTesto: text(),
    valoreOriginale: text(), // [D67]
    nota: text(), // [D84]
    facoltativo: boolean().notNull().default(false),
  },
  (t) => [
    uniqueIndex("recipe_ingredient_posizione_uq").on(t.recipeId, t.posizione),
    index("recipe_ingredient_variant_idx").on(t.variantId),
    check("recipe_ingredient_unita_ammessa", sql`${t.unita} is null or ${t.unita} in (${valoriAmmessi(UNITA)})`),
    // O quantità numerica con unità, o quantità a testo [D58, D67].
    check(
      "recipe_ingredient_quantita",
      sql`(${t.quantita} is not null and ${t.unita} is not null and ${t.quantitaTesto} is null)
        or (${t.quantita} is null and ${t.unita} is null and ${t.quantitaTesto} is not null)`,
    ),
  ],
);

export const recipeStep = pgTable(
  "recipe_step",
  {
    id: serial().primaryKey(),
    recipeId: integer()
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    posizione: integer().notNull(),
    testo: text().notNull(),
  },
  (t) => [uniqueIndex("recipe_step_posizione_uq").on(t.recipeId, t.posizione)],
);

export const tag = pgTable(
  "tag",
  {
    id: serial().primaryKey(),
    nome: text().notNull(),
  },
  (t) => [uniqueIndex("tag_nome_uq").on(sql`lower(${t.nome})`)],
);

export const recipeTag = pgTable(
  "recipe_tag",
  {
    recipeId: integer()
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    tagId: integer()
      .notNull()
      .references(() => tag.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.recipeId, t.tagId] }), index("recipe_tag_tag_idx").on(t.tagId)],
);

export const recipeRelations = relations(recipe, ({ one, many }) => ({
  ingredienti: many(recipeIngredient),
  passaggi: many(recipeStep),
  tag: many(recipeTag),
  ricettaDiPartenza: one(recipe, { fields: [recipe.ricettaDiPartenzaId], references: [recipe.id] }),
}));

export const recipeIngredientRelations = relations(recipeIngredient, ({ one }) => ({
  ricetta: one(recipe, { fields: [recipeIngredient.recipeId], references: [recipe.id] }),
  variante: one(ingredientVariant, { fields: [recipeIngredient.variantId], references: [ingredientVariant.id] }),
}));

export const recipeStepRelations = relations(recipeStep, ({ one }) => ({
  ricetta: one(recipe, { fields: [recipeStep.recipeId], references: [recipe.id] }),
}));

export const tagRelations = relations(tag, ({ many }) => ({
  ricette: many(recipeTag),
}));

export const recipeTagRelations = relations(recipeTag, ({ one }) => ({
  ricetta: one(recipe, { fields: [recipeTag.recipeId], references: [recipe.id] }),
  tag: one(tag, { fields: [recipeTag.tagId], references: [tag.id] }),
}));
