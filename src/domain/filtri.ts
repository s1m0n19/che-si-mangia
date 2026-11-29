/**
 * Lista dell'archivio [D45, RF-04]: ricerca per nome e filtri rapidi (portata, preferiti, tag).
 * Funzione pura: oggi la usa il server, dalla fase 3 la copia locale nel browser.
 */
import type { Portata } from "./ricetta";
import { normalizzaNome } from "./testo";

export interface VoceArchivio {
  id: number;
  titolo: string;
  portata: Portata;
  /** Preparazione + cottura; null se nessuno dei due è indicato. */
  tempoTotaleMin: number | null;
  preferito: boolean;
  tag: string[];
}

export interface FiltriArchivio {
  testo: string;
  portata: Portata | null;
  soloPreferiti: boolean;
  tag: string | null;
}

export const NESSUN_FILTRO: FiltriArchivio = { testo: "", portata: null, soloPreferiti: false, tag: null };

export function tempoTotale(preparazione: number | null, cottura: number | null): number | null {
  return preparazione === null && cottura === null ? null : (preparazione ?? 0) + (cottura ?? 0);
}

/** Ricette che passano tutti i filtri, in ordine alfabetico. Il testo cerca ogni parola nel titolo. */
export function filtraRicette(ricette: VoceArchivio[], f: FiltriArchivio): VoceArchivio[] {
  const parole = normalizzaNome(f.testo).split(" ").filter(Boolean);
  const tag = f.tag === null ? null : normalizzaNome(f.tag);
  return ricette
    .filter((r) => {
      if (f.portata !== null && r.portata !== f.portata) return false;
      if (f.soloPreferiti && !r.preferito) return false;
      if (tag !== null && !r.tag.some((t) => normalizzaNome(t) === tag)) return false;
      const titolo = normalizzaNome(r.titolo);
      return parole.every((p) => titolo.includes(p));
    })
    .sort((a, b) => a.titolo.localeCompare(b.titolo, "it"));
}
