/**
 * Lista dell'archivio [D45, RF-04]: ricerca per nome e filtri rapidi (portata, preferiti, tag).
 * Funzione pura: oggi la usa il server, dalla fase 3 la copia locale nel browser.
 */
import { DIFFICOLTA, type Attrezzo, type Difficolta, type Portata } from "./ricetta";
import { normalizzaNome } from "./testo";

export interface VoceArchivio {
  id: number;
  titolo: string;
  portata: Portata;
  /** Preparazione + cottura; null se nessuno dei due è indicato. */
  tempoTotaleMin: number | null;
  preferito: boolean;
  tag: string[];
  difficolta: Difficolta | null;
  attrezzatura: Attrezzo[];
}

export interface FiltriArchivio {
  testo: string;
  portata: Portata | null;
  soloPreferiti: boolean;
  tag: string | null;
  difficoltaMax: DifficoltaMassima;
  senzaAttrezzi: Attrezzo[];
}

export const NESSUN_FILTRO: FiltriArchivio = { testo: "", portata: null, soloPreferiti: false, tag: null, difficoltaMax: null, senzaAttrezzi: [] };

/** Filtro di difficoltà (fase 9): "facile" = solo facili, "media" = facili e medie, null = qualsiasi. */
export type DifficoltaMassima = Exclude<Difficolta, "impegnativa"> | null;

export const NOMI_DIFFICOLTA_MASSIMA: Record<Exclude<DifficoltaMassima, null>, string> = { facile: "Solo facili", media: "Facili e medie" };

/**
 * Difficoltà e attrezzi (fase 9): con un filtro di difficoltà passano solo le ricette con difficoltà
 * indicata e non oltre; un attrezzo escluso scarta le ricette che lo usano.
 */
export function passaDifficoltaAttrezzi(r: { difficolta: Difficolta | null; attrezzatura: Attrezzo[] }, f: { difficoltaMax: DifficoltaMassima; senzaAttrezzi: Attrezzo[] }): boolean {
  if (f.difficoltaMax !== null && (r.difficolta === null || DIFFICOLTA.indexOf(r.difficolta) > DIFFICOLTA.indexOf(f.difficoltaMax))) return false;
  return !r.attrezzatura.some((a) => f.senzaAttrezzi.includes(a));
}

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
      if (!passaDifficoltaAttrezzi(r, f)) return false;
      if (tag !== null && !r.tag.some((t) => normalizzaNome(t) === tag)) return false;
      const titolo = normalizzaNome(r.titolo);
      return parole.every((p) => titolo.includes(p));
    })
    .sort((a, b) => a.titolo.localeCompare(b.titolo, "it"));
}
