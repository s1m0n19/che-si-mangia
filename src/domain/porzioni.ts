/**
 * Ricalcolo delle porzioni con arrotondamenti "da cucina" (SPEC §11.5, D65, D82).
 */
import { UNITA_A_PEZZI, type RigaIngrediente, type Unita } from "./ricetta";

export interface QuantitaRicalcolata {
  quantita: number;
  /** Il valore mostrato differisce dal calcolo esatto: accanto va il segno di "arrotondato". */
  arrotondato: boolean;
}

/** Arrotonda una quantità già moltiplicata secondo la sua unità. */
export function arrotondaDaCucina(valore: number, unita: Unita): number {
  if (UNITA_A_PEZZI.includes(unita)) return Math.max(1, Math.round(valore));
  if (unita === "cucchiaio" || unita === "cucchiaino") return Math.max(0.5, Math.round(valore * 2) / 2);
  // g e ml: sotto 100 multipli di 5, da 100 in su multipli di 10.
  // Sotto i 5 (lievito, spezie) un multiplo di 5 snaturerebbe la dose: si arrotonda all'intero, minimo 1.
  if (valore < 5) return Math.max(1, Math.round(valore));
  if (valore < 100) return Math.round(valore / 5) * 5;
  return Math.round(valore / 10) * 10;
}

/** `quantità × persone / porzioni di riferimento`, arrotondata; alle porzioni di riferimento resta l'originale. */
export function ricalcola(quantita: number, unita: Unita, porzioniRiferimento: number, persone: number): QuantitaRicalcolata {
  if (persone === porzioniRiferimento) return { quantita, arrotondato: false };
  const esatta = (quantita * persone) / porzioniRiferimento;
  const mostrata = arrotondaDaCucina(esatta, unita);
  return { quantita: mostrata, arrotondato: Math.abs(mostrata - esatta) > 1e-9 };
}

/** Righe della ricetta per un numero di persone: le quantità a testo ("q.b.") restano invariate. */
export function righePerPersone<R extends Pick<RigaIngrediente, "quantita" | "unita" | "quantitaTesto">>(
  righe: R[],
  porzioniRiferimento: number,
  persone: number,
): (R & { arrotondato: boolean })[] {
  return righe.map((r) => {
    if (r.quantita === null || r.unita === null) return { ...r, arrotondato: false };
    const x = ricalcola(r.quantita, r.unita, porzioniRiferimento, persone);
    return { ...r, quantita: x.quantita, arrotondato: x.arrotondato };
  });
}
