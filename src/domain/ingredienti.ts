/**
 * Elenco degli ingredienti (SPEC §8.3, D34, D55, D69, D86, D87).
 *
 * `ElencoCategoria` è anche il formato della risposta IA di
 * `generaElencoIngredienti`: campi sempre presenti, `null` = eredita dalla famiglia.
 */
import { z } from "zod";
import { normalizzaNome } from "./testo";

export const CATEGORIE = [
  "Verdure e ortaggi",
  "Frutta",
  "Erbe aromatiche e spezie",
  "Carne e salumi",
  "Pesce, molluschi e crostacei",
  "Latte, latticini e uova",
  "Formaggi",
  "Cereali, farine e amidi",
  "Pasta, riso e pane",
  "Legumi",
  "Frutta secca e semi",
  "Oli, grassi, aceti e condimenti",
  "Conserve, sottoli e sottaceti",
  "Dolci e pasticceria",
  "Vini e alcolici da cucina",
  "Dal mondo",
] as const;
export type Categoria = (typeof CATEGORIE)[number];

export const PROPRIETA = ["glutine", "lattosio", "carnePesce", "origineAnimale"] as const;
export type Proprieta = (typeof PROPRIETA)[number];

export const VarianteElenco = z.strictObject({
  nome: z.string().describe("Nome al singolare, come si scrive in una ricetta"),
  glutine: z.boolean().nullable().describe("null se uguale alla famiglia"),
  lattosio: z.boolean().nullable().describe("null se uguale alla famiglia"),
  carnePesce: z.boolean().nullable().describe("null se uguale alla famiglia"),
  origineAnimale: z.boolean().nullable().describe("null se uguale alla famiglia"),
  sinonimi: z.array(z.string()).describe("Plurale, forme alternative e nomi regionali diffusi; vuoto se non ce ne sono"),
});
export type VarianteElenco = z.infer<typeof VarianteElenco>;

export const FamigliaElenco = z.strictObject({
  nome: z.string(),
  glutine: z.boolean(),
  lattosio: z.boolean(),
  carnePesce: z.boolean(),
  origineAnimale: z.boolean(),
  varianti: z.array(VarianteElenco).describe("La prima è la variante generica, con lo stesso nome della famiglia"),
});
export type FamigliaElenco = z.infer<typeof FamigliaElenco>;

export const ElencoCategoria = z.strictObject({ famiglie: z.array(FamigliaElenco) });
export type ElencoCategoria = z.infer<typeof ElencoCategoria>;

/** Valore effettivo di una proprietà della variante (null = quello della famiglia). */
export function proprietaEffettiva(f: FamigliaElenco, v: VarianteElenco, p: Proprieta): boolean {
  return v[p] ?? f[p];
}

/**
 * Forma canonica: proprietà della variante uguali alla famiglia → null,
 * sinonimi senza spazi superflui, senza doppioni e diversi dal nome stesso.
 */
export function normalizzaElenco(e: ElencoCategoria): ElencoCategoria {
  return {
    famiglie: e.famiglie.map((f) => ({
      ...f,
      nome: f.nome.trim(),
      varianti: f.varianti.map((v) => {
        const nome = v.nome.trim();
        const visti = new Set([normalizzaNome(nome)]);
        const sinonimi = v.sinonimi
          .map((s) => s.trim())
          .filter((s) => {
            const n = normalizzaNome(s);
            if (!n || visti.has(n)) return false;
            visti.add(n);
            return true;
          });
        const out: VarianteElenco = { ...v, nome, sinonimi };
        for (const p of PROPRIETA) if (out[p] === f[p]) out[p] = null;
        return out;
      }),
    })),
  };
}

/** Nomi (famiglie, varianti, sinonimi) già usati, in forma normalizzata, con chi li usa. */
export function indiceNomi(elenchi: ElencoCategoria[]): Map<string, string[]> {
  const indice = new Map<string, string[]>();
  const aggiungi = (testo: string, chi: string) => {
    const n = normalizzaNome(testo);
    indice.set(n, [...(indice.get(n) ?? []), chi]);
  };
  for (const e of elenchi)
    for (const f of e.famiglie) {
      for (const v of f.varianti) {
        aggiungi(v.nome, `variante "${v.nome}" (${f.nome})`);
        for (const s of v.sinonimi) aggiungi(s, `sinonimo "${s}" di "${v.nome}"`);
      }
    }
  return indice;
}

/**
 * Problemi di un elenco (una o più categorie): elenco vuoto = valido.
 * `giaPresenti`: nomi normalizzati di altre categorie, da non ripetere.
 */
export function problemiElenco(e: ElencoCategoria, giaPresenti: Set<string> = new Set()): string[] {
  const p: string[] = [];
  if (e.famiglie.length === 0) p.push("nessuna famiglia");
  const nomiFamiglie = new Set<string>();

  for (const f of e.famiglie) {
    const nf = normalizzaNome(f.nome);
    if (!nf) p.push("famiglia senza nome");
    if (nomiFamiglie.has(nf)) p.push(`famiglia ripetuta: ${f.nome}`);
    nomiFamiglie.add(nf);
    if (f.carnePesce && !f.origineAnimale) p.push(`${f.nome}: carne o pesce ma non di origine animale`);
    if (!f.varianti.some((v) => normalizzaNome(v.nome) === nf)) p.push(`${f.nome}: manca la variante generica con lo stesso nome`);
    for (const v of f.varianti) {
      if (!normalizzaNome(v.nome)) p.push(`${f.nome}: variante senza nome`);
      if (proprietaEffettiva(f, v, "carnePesce") && !proprietaEffettiva(f, v, "origineAnimale")) {
        p.push(`${v.nome}: carne o pesce ma non di origine animale`);
      }
    }
  }

  for (const [nome, chi] of indiceNomi([e])) {
    if (chi.length > 1) p.push(`nome usato più volte: "${nome}" → ${chi.join("; ")}`);
    if (giaPresenti.has(nome)) p.push(`già presente in un'altra categoria: "${nome}" (${chi[0]})`);
  }
  return p;
}

export function contaVarianti(e: ElencoCategoria): number {
  return e.famiglie.reduce((n, f) => n + f.varianti.length, 0);
}
