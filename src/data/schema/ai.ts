import { index, integer, jsonb, numeric, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import type { ParametriIdee, RicettaGenerata } from "@/domain/idee";
import type { Idea } from "@/domain/ricetta";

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

/**
 * Idee dell'IA e ricette generate da esse, non salvate (ARCHITETTURA §3.3, D56): una riga per ogni
 * richiesta di idee, con i parametri (nomi, non id) per ripeterla o generare la ricetta di un'idea.
 * Le righe più vecchie di 7 giorni si cancellano; le ricette salvate escono da "Idee recenti".
 */
export const aiIdea = pgTable(
  "ai_idea",
  {
    id: serial().primaryKey(),
    creataIl: timestamp({ withTimezone: true }).notNull().defaultNow(),
    parametri: jsonb().$type<ParametriIdee>().notNull(),
    idee: jsonb().$type<Idea[]>().notNull(),
    ricette: jsonb().$type<Record<string, RicettaGenerata>>().notNull().default({}),
  },
  (t) => [index("ai_idea_creata_il_idx").on(t.creataIl)],
);
