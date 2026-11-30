/**
 * Autocompletamento degli ingredienti nella revisione [D38, D69]: cerca nei nomi delle
 * varianti e nei loro sinonimi; a parità di corrispondenza vengono prima i più usati.
 * Gira nel browser sull'elenco completo (poche centinaia di voci).
 */
import type { Proprieta } from "./ingredienti";
import { normalizzaNome } from "./testo";

export interface VoceIngrediente {
  id: number;
  nome: string;
  famiglia: string;
  categoria: string;
  /** Quante ricette lo usano (contatore_uso). */
  usi: number;
  sinonimi: string[];
}

export interface FamigliaPerRevisione {
  id: number;
  nome: string;
  categoria: string;
  proprieta: Record<Proprieta, boolean>;
}

/** Quanto serve alla revisione: le varianti per l'autocompletamento e le famiglie per classificare. */
export interface ElencoPerRevisione {
  voci: VoceIngrediente[];
  famiglie: FamigliaPerRevisione[];
}

export interface Suggerimento {
  id: number;
  nome: string;
  famiglia: string;
  categoria: string;
  usi: number;
  /** Il sinonimo che corrisponde, se il nome non corrisponde direttamente. */
  sinonimo: string | null;
  /** Il testo scritto coincide con il nome o con un sinonimo. */
  esatto: boolean;
}

/** 0 = uguale, 1 = inizia (anche da una parola interna), 2 = contiene; null = nessuna corrispondenza. */
function livello(testo: string, q: string): number | null {
  if (testo === q) return 0;
  if (testo.startsWith(q) || testo.includes(` ${q}`)) return 1;
  if (testo.includes(q)) return 2;
  return null;
}

export function suggerisciIngredienti(elenco: VoceIngrediente[], testo: string, massimo = 6): Suggerimento[] {
  const q = normalizzaNome(testo);
  if (!q) return [];
  const trovati: (Suggerimento & { punteggio: number })[] = [];
  for (const v of elenco) {
    const n = livello(normalizzaNome(v.nome), q);
    let migliore = n === null ? null : n * 2; // il nome vale più di un sinonimo allo stesso livello
    let sinonimo: string | null = null;
    for (const s of v.sinonimi) {
      const l = livello(normalizzaNome(s), q);
      if (l !== null && (migliore === null || l * 2 + 1 < migliore)) {
        migliore = l * 2 + 1;
        sinonimo = s;
      }
    }
    if (migliore === null) continue;
    trovati.push({
      id: v.id,
      nome: v.nome,
      famiglia: v.famiglia,
      categoria: v.categoria,
      usi: v.usi,
      sinonimo,
      esatto: migliore <= 1,
      punteggio: migliore,
    });
  }
  // Uguali prima di tutto; poi chi inizia con il testo, poi chi lo contiene; in ogni fascia i più usati.
  const fascia = (p: number) => (p <= 1 ? 0 : p <= 3 ? 1 : 2);
  trovati.sort(
    (a, b) =>
      fascia(a.punteggio) - fascia(b.punteggio) ||
      b.usi - a.usi ||
      a.punteggio - b.punteggio ||
      a.nome.length - b.nome.length ||
      a.nome.localeCompare(b.nome, "it"),
  );
  return trovati.slice(0, massimo).map(({ punteggio, ...s }) => (void punteggio, s));
}

/**
 * Nomi normalizzati che il server riconosce al salvataggio (come `indiceVarianti`):
 * nomi e sinonimi delle varianti, e nomi delle famiglie che hanno la variante generica.
 */
export function nomiRiconosciuti(elenco: VoceIngrediente[]): Set<string> {
  const nomi = new Set<string>();
  for (const v of elenco) {
    const n = normalizzaNome(v.nome);
    nomi.add(n);
    for (const s of v.sinonimi) nomi.add(normalizzaNome(s));
    if (n === normalizzaNome(v.famiglia)) nomi.add(n);
  }
  return nomi;
}
