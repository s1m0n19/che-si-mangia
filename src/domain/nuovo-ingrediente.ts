/**
 * Ingrediente creato dalla revisione quando non è nell'elenco [D23, D34, SPEC §8.3].
 * Va in una famiglia esistente (le proprietà uguali a quelle della famiglia si salvano come null,
 * cioè "eredita") oppure in una famiglia nuova con lo stesso nome, di cui diventa la variante generica [D89].
 */
import { z } from "zod";
import { CATEGORIE, PROPRIETA, type Proprieta } from "./ingredienti";
import { normalizzaNome } from "./testo";

export const NuovoIngrediente = z.object({
  nome: z.string(),
  famiglia: z.discriminatedUnion("tipo", [
    z.object({ tipo: z.literal("esistente"), id: z.number().int().positive() }),
    z.object({ tipo: z.literal("nuova"), categoria: z.enum(CATEGORIE) }),
  ]),
  glutine: z.boolean(),
  lattosio: z.boolean(),
  carnePesce: z.boolean(),
  origineAnimale: z.boolean(),
});
export type NuovoIngrediente = z.infer<typeof NuovoIngrediente>;

export type Proprieta4 = Record<Proprieta, boolean>;

/** Nome come si salva: minuscolo, spazi singoli. */
export function nomeIngrediente(nome: string): string {
  return nome.replace(/\s+/g, " ").trim().toLocaleLowerCase("it").replace(/[’‘]/g, "'");
}

/**
 * Problemi prima della creazione: vuoto = si può creare.
 * `nomiPresenti`: nomi normalizzati già usati da varianti, sinonimi e famiglie (vedi `indiceVarianti`).
 */
export function problemiNuovoIngrediente(n: NuovoIngrediente, nomiPresenti: { has(nome: string): boolean }): string[] {
  const p: string[] = [];
  const nome = normalizzaNome(n.nome);
  if (!nome) p.push("nome mancante");
  else if (nomiPresenti.has(nome)) p.push(`«${nomeIngrediente(n.nome)}» è già nell'elenco`);
  if (n.carnePesce && !n.origineAnimale) p.push("carne o pesce, ma non di origine animale");
  if (n.lattosio && !n.origineAnimale) p.push("contiene lattosio, ma non è di origine animale");
  return p;
}

/** Proprietà da salvare sulla variante in una famiglia esistente: null dove coincidono con la famiglia [D34]. */
export function proprietaDaSalvare(famiglia: Proprieta4, scelte: Proprieta4): Record<Proprieta, boolean | null> {
  const out = {} as Record<Proprieta, boolean | null>;
  for (const k of PROPRIETA) out[k] = scelte[k] === famiglia[k] ? null : scelte[k];
  return out;
}
