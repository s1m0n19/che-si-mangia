/**
 * Come si mostrano quantità, portate e tempi nelle pagine (scheda, lista).
 */
import type { Portata, RigaIngrediente, Unita } from "./ricetta";

export const NOMI_PORTATE: Record<Portata, string> = {
  antipasto: "Antipasto",
  primo: "Primo",
  secondo: "Secondo",
  contorno: "Contorno",
  "piatto unico": "Piatto unico",
  dolce: "Dolce",
  "lievitati e pane": "Lievitati e pane",
};

const PLURALI: Partial<Record<Unita, string>> = {
  cucchiaio: "cucchiai",
  cucchiaino: "cucchiaini",
  spicchio: "spicchi",
  foglia: "foglie",
  fetta: "fette",
  rametto: "rametti",
  pizzico: "pizzichi",
};

/** 1.5 → "1,5"; al massimo due decimali. */
export function formattaNumero(n: number): string {
  return new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 }).format(n);
}

/**
 * Quantità di una riga: "500 g", "2 cucchiai", "1 spicchio", "q.b.".
 * Per i pezzi si scrive solo il numero ("2" uova).
 */
export function formattaQuantita(r: Pick<RigaIngrediente, "quantita" | "unita" | "quantitaTesto">): string {
  if (r.quantitaTesto !== null) return r.quantitaTesto;
  if (r.quantita === null || r.unita === null) return "";
  const n = formattaNumero(r.quantita);
  if (r.unita === "pezzo") return n;
  const unita = r.quantita > 1 ? (PLURALI[r.unita] ?? r.unita) : r.unita;
  return `${n} ${unita}`;
}

/** 40 → "40 min"; null → null. */
export function formattaMinuti(min: number | null): string | null {
  return min === null ? null : `${min} min`;
}

export function formattaPersone(n: number): string {
  return n === 1 ? "1 persona" : `${n} persone`;
}
