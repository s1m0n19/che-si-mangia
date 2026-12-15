/**
 * "Sorprendimi" (fase 8, D101): una ricetta dell'archivio da cucinare adesso. Pesca tra le
 * "Fattibili subito" della ricerca in corso (filtri e restrizioni compresi), escluse quelle aperte
 * negli ultimi 7 giorni; se non ce ne sono, tra quelle a cui manca un solo ingrediente. Logica pura,
 * con il generatore casuale passato da fuori per i test. Gira nel browser.
 */
import type { Esito, Risultato } from "./ricerca";

export const GIORNI_RECENTI = 7;
const GIORNO_MS = 24 * 60 * 60 * 1000;

const nonRecente = (r: Risultato, adesso: number) => r.ricetta.apertaIl === null || adesso - r.ricetta.apertaIl >= GIORNI_RECENTI * GIORNO_MS;

/** Ricette tra cui pescare: fattibili non recenti, altrimenti con un solo mancante e non recenti. */
export function candidatiSorpresa(esito: Esito, adesso: number): Risultato[] {
  const fattibili = esito.fattibili.filter((r) => nonRecente(r, adesso));
  if (fattibili.length) return fattibili;
  return esito.mancaQualcosa.filter((r) => r.mancanti.length === 1 && nonRecente(r, adesso));
}

/**
 * Pesca una ricetta evitando quelle già proposte in questo giro; finiti i candidati, il giro
 * ricomincia (senza ripetere subito l'ultima). Null se non c'è niente da proporre.
 */
export function pescaSorpresa(candidati: Risultato[], giaProposte: number[], casuale: () => number = Math.random): { scelta: Risultato; giro: number[] } | null {
  if (!candidati.length) return null;
  let restanti = candidati.filter((r) => !giaProposte.includes(r.ricetta.id));
  let giro = giaProposte;
  if (!restanti.length) {
    const ultima = giaProposte.at(-1);
    restanti = candidati.length > 1 ? candidati.filter((r) => r.ricetta.id !== ultima) : candidati;
    giro = [];
  }
  const scelta = restanti[Math.min(restanti.length - 1, Math.floor(casuale() * restanti.length))];
  return { scelta, giro: [...giro, scelta.ricetta.id] };
}

/** "non la apri da 3 settimane", "mai aperta". */
export function daQuantoNonLaApri(apertaIl: number | null, adesso: number): string {
  if (apertaIl === null) return "mai aperta";
  const giorni = Math.floor((adesso - apertaIl) / GIORNO_MS);
  if (giorni < 14) return `non la apri da ${giorni} giorni`;
  if (giorni < 60) return `non la apri da ${Math.floor(giorni / 7)} settimane`;
  return `non la apri da ${Math.floor(giorni / 30)} mesi`;
}
