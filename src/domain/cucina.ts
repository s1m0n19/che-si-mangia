/**
 * Modalità cucina e "In corso oggi" (SPEC §6.5, RF-42, RF-45, D29, D31).
 * Logica pura: giorno di riferimento, spunte, passaggio corrente, avanzamento.
 */
import type { Proprieta } from "./ingredienti";
import { PROPRIETA_VIETATA, RESTRIZIONI, type Restrizione } from "./ricerca";

/** Fuso di riferimento del "giorno" di cottura: uguale per tutti i dispositivi (fase 4). */
export const FUSO_ORARIO = "Europe/Rome";

/** Giorno (AAAA-MM-GG) di un istante nel fuso di Roma: lo stato di cottura vale fino a mezzanotte. */
export function giornoDi(istante: Date, fuso = FUSO_ORARIO): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit" }).format(istante);
}

/** Spunte valide per un elenco di `totale` elementi: indici interi nel limite, senza doppioni, in ordine. */
export function spunteValide(spunte: number[], totale: number): number[] {
  return [...new Set(spunte.filter((i) => Number.isInteger(i) && i >= 0 && i < totale))].sort((a, b) => a - b);
}

/** Aggiunge o toglie una spunta. */
export function alternaSpunta(spunte: number[], indice: number): number[] {
  return spunte.includes(indice) ? spunte.filter((i) => i !== indice) : [...spunte, indice].sort((a, b) => a - b);
}

/** Passaggio corrente: il primo non spuntato (indice da 0); null se sono tutti spuntati [RF-42]. */
export function passaggioCorrente(totale: number, spuntati: number[]): number | null {
  for (let i = 0; i < totale; i++) if (!spuntati.includes(i)) return i;
  return null;
}

export interface Avanzamento {
  /** Numero del passaggio corrente (da 1); uguale a `totale` quando sono tutti spuntati. */
  corrente: number;
  totale: number;
  finita: boolean;
  /** Quota di passaggi spuntati, da 0 a 1, per la barra della home. */
  quota: number;
}

/** "Passaggio 3 di 6" per la home ("In corso oggi"). */
export function avanzamento(totale: number, spuntati: number[]): Avanzamento {
  const validi = spunteValide(spuntati, totale);
  const c = passaggioCorrente(totale, validi);
  return {
    corrente: c === null ? totale : c + 1,
    totale,
    finita: totale > 0 && c === null,
    quota: totale === 0 ? 0 : validi.length / totale,
  };
}

/**
 * Righe facoltative da omettere per rispettare le restrizioni arrivate dalla ricerca [RF-46, D62, CA-17].
 * Restituisce le posizioni (indici) delle righe; gli essenziali non si omettono mai.
 */
export function daOmettere(
  righe: { facoltativo: boolean; proprieta: Record<Proprieta, boolean> }[],
  restrizioni: Restrizione[],
): Set<number> {
  const vietate = restrizioni.map((r) => PROPRIETA_VIETATA[r]);
  const out = new Set<number>();
  righe.forEach((r, i) => {
    if (r.facoltativo && vietate.some((p) => r.proprieta[p])) out.add(i);
  });
  return out;
}

/** Restrizioni passate nell'indirizzo (`?senza=glutine,lattosio`): solo quelle conosciute. */
export function leggiRestrizioni(valore: string | string[] | undefined): Restrizione[] {
  const testo = Array.isArray(valore) ? valore.join(",") : (valore ?? "");
  return RESTRIZIONI.filter((r) => testo.split(",").includes(r));
}
