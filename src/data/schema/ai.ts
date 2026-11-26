import { index, integer, numeric, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/** Una riga per chiamata IA: base per costi, tempi e tetto di spesa [D53, ARCHITETTURA §3.3]. */
export const aiUsage = pgTable(
  "ai_usage",
  {
    id: serial().primaryKey(),
    creatoIl: timestamp({ withTimezone: true }).notNull().defaultNow(),
    compito: text().notNull(),
    fornitore: text().notNull(),
    modello: text().notNull(),
    tentativo: integer().notNull(),
    esito: text().notNull(), // ok | non_valida | errore
    tokenIngresso: integer().notNull(),
    tokenIngressoCache: integer().notNull(),
    tokenUscita: integer().notNull(),
    costoUsd: numeric({ precision: 12, scale: 6, mode: "number" }), // null se il prezzo del modello non è noto
    durataMs: integer().notNull(),
  },
  (t) => [index("ai_usage_creato_il_idx").on(t.creatoIl)],
);
