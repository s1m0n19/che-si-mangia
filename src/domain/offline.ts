/**
 * Consultazione offline (fase 10, D101): forma della copia dei dati sul dispositivo, vista da mostrare
 * per un indirizzo, età della copia, coda delle spunte fatte senza rete. Logica pura, con test.
 */
import { FUSO_ORARIO, giornoDi } from "./cucina";
import type { VoceArchivio } from "./filtri";
import type { Proprieta4 } from "./gestione-ingredienti";
import type { IngredienteRicerca, RicettaRicerca } from "./ricerca";
import type { Ricetta } from "./ricetta";
import type { VoceLista } from "./spesa";
import type { VoceIngrediente } from "./suggerimenti";

export const VERSIONE_COPIA = 1;
/** Indirizzo con cui la copia sta nella Cache Storage (non passa dal service worker). */
export const INDIRIZZO_COPIA = "/api/offline";
export const CACHE_COPIA = "che-si-mangia-offline";
/** Una copia più giovane di così non si riscarica a ogni apertura. */
export const MINUTI_TRA_AGGIORNAMENTI = 5;

export interface StatoCotturaCopia {
  recipeId: number;
  persone: number;
  ingredientiSpuntati: number[];
  passaggiSpuntati: number[];
}

export interface CopiaOffline {
  versione: typeof VERSIONE_COPIA;
  aggiornataIl: string;
  /** Giorno (Roma) dello stato di cottura incluso. */
  giorno: string;
  ricette: { id: number; preferito: boolean; ricetta: Ricetta; proprietaRighe: Proprieta4[] }[];
  archivio: VoceArchivio[];
  ricerca: { ricette: RicettaRicerca[]; catalogo: IngredienteRicerca[]; voci: VoceIngrediente[]; base: number[] };
  spesa: VoceLista[];
  cottura: StatoCotturaCopia[];
}

export type Vista =
  | { tipo: "home" }
  | { tipo: "archivio" }
  | { tipo: "ricetta"; id: number }
  | { tipo: "cucina"; id: number }
  | { tipo: "spesa" }
  | { tipo: "cosa-cucino" }
  | { tipo: "non-disponibile"; cosa: string };

const COSA_SERVE_RETE: [RegExp, string][] = [
  [/^\/aggiungi/, "Aggiungere una ricetta"],
  [/^\/ricette\/\d+\/(modifica|variante)/, "Modificare una ricetta"],
  [/^\/impostazioni/, "Le impostazioni"],
  [/^\/idee/, "Le idee dell'IA"],
];

/** Vista dell'app offline per un indirizzo dell'app; ciò che chiede il server diventa "non disponibile". */
export function vistaDa(pathname: string): Vista {
  const p = pathname.replace(/\/+$/, "") || "/";
  const cucina = /^\/ricette\/(\d+)\/cucina$/.exec(p);
  if (cucina) return { tipo: "cucina", id: Number(cucina[1]) };
  const ricetta = /^\/ricette\/(\d+)$/.exec(p);
  if (ricetta) return { tipo: "ricetta", id: Number(ricetta[1]) };
  if (p === "/ricette") return { tipo: "archivio" };
  if (p === "/spesa") return { tipo: "spesa" };
  if (p === "/cosa-cucino") return { tipo: "cosa-cucino" };
  for (const [re, cosa] of COSA_SERVE_RETE) if (re.test(p)) return { tipo: "non-disponibile", cosa };
  return { tipo: "home" };
}

/** "ricette aggiornate oggi alle 9:05", "ieri alle 18:32", "il 12 dicembre". */
export function etaCopia(aggiornataIl: string, adesso: Date): string {
  const quando = new Date(aggiornataIl);
  const giorni = Math.round((Date.parse(giornoDi(adesso)) - Date.parse(giornoDi(quando))) / 86_400_000);
  const ora = new Intl.DateTimeFormat("it-IT", { timeZone: FUSO_ORARIO, hour: "numeric", minute: "2-digit" }).format(quando);
  if (giorni <= 0) return `ricette aggiornate oggi alle ${ora}`;
  if (giorni === 1) return `ricette aggiornate ieri alle ${ora}`;
  return `ricette aggiornate il ${new Intl.DateTimeFormat("it-IT", { timeZone: FUSO_ORARIO, day: "numeric", month: "long" }).format(quando)}`;
}

/** La copia va riscaricata (manca, è vecchia di versione, o sono passati abbastanza minuti). */
export function copiaDaAggiornare(copia: Pick<CopiaOffline, "versione" | "aggiornataIl"> | null, adesso: Date): boolean {
  if (!copia || copia.versione !== VERSIONE_COPIA) return true;
  return adesso.getTime() - Date.parse(copia.aggiornataIl) > MINUTI_TRA_AGGIORNAMENTI * 60_000;
}

/** Spunta fatta senza rete, da inviare al ritorno della rete. */
export type SpuntaInCoda =
  | { tipo: "cucina"; recipeId: number; giorno: string; persone: number; ingredientiSpuntati: number[]; passaggiSpuntati: number[] }
  | { tipo: "spesa"; id: number; spuntata: boolean };

/** Aggiunge alla coda: per la stessa ricetta (e giorno) o la stessa voce della lista vale l'ultima. */
export function accoda(coda: SpuntaInCoda[], s: SpuntaInCoda): SpuntaInCoda[] {
  const stessa = (x: SpuntaInCoda) =>
    x.tipo === s.tipo && (x.tipo === "cucina" && s.tipo === "cucina" ? x.recipeId === s.recipeId && x.giorno === s.giorno : x.tipo === "spesa" && s.tipo === "spesa" && x.id === s.id);
  return [...coda.filter((x) => !stessa(x)), s];
}

/** Le spunte di cucina dei giorni passati non servono più (lo stato vale fino a mezzanotte). */
export function daInviare(coda: SpuntaInCoda[], adesso: Date): SpuntaInCoda[] {
  const oggi = giornoDi(adesso);
  return coda.filter((x) => x.tipo === "spesa" || x.giorno === oggi);
}
