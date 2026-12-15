/**
 * Ricerca per ingredienti, "Cosa cucino?" (SPEC §11.1–11.4, D9–D12, D62–D64, D91).
 * Gira nel browser sulla copia locale dei dati, a ogni tasto [D74, RNF-11]: nessuna chiamata all'IA.
 */
import type { Proprieta } from "./ingredienti";
import { passaDifficoltaAttrezzi, type DifficoltaMassima } from "./filtri";
import type { Attrezzo, Difficolta, Portata } from "./ricetta";

/** Un ingrediente dell'elenco, con le proprietà già risolte (variante o, se null, famiglia). */
export interface IngredienteRicerca {
  variantId: number;
  familyId: number;
  nome: string;
  /** Variante generica: sta per tutta la famiglia [D89, D92]. */
  generica: boolean;
  proprieta: Record<Proprieta, boolean>;
}

export interface RicettaRicerca {
  id: number;
  titolo: string;
  portata: Portata;
  tempoTotaleMin: number | null;
  preferito: boolean;
  difficolta: Difficolta | null;
  attrezzatura: Attrezzo[];
  /** Ultima apertura (millisecondi), per "Sorprendimi"; null se mai aperta. */
  apertaIl: number | null;
  righe: { variantId: number; facoltativo: boolean }[];
}

export const RESTRIZIONI = ["glutine", "lattosio", "vegetariano", "vegano"] as const;
export type Restrizione = (typeof RESTRIZIONI)[number];

/** Proprietà vietata da ciascuna restrizione [D33]. */
export const PROPRIETA_VIETATA: Record<Restrizione, Proprieta> = {
  glutine: "glutine",
  lattosio: "lattosio",
  vegetariano: "carnePesce",
  vegano: "origineAnimale",
};

export const NOMI_RESTRIZIONI: Record<Restrizione, string> = {
  glutine: "senza glutine",
  lattosio: "senza lattosio",
  vegetariano: "vegetariano",
  vegano: "vegano",
};

export interface Richiesta {
  /** Varianti dichiarate (la generica vale per la famiglia). */
  dichiarati: number[];
  base: number[];
  staseraManca: number[];
  tempoMax: number | null;
  portata: Portata | null;
  /** Varianti escluse (la generica esclude tutta la famiglia) [D64]. */
  esclusi: number[];
  restrizioni: Restrizione[];
  /** Fase 9: difficoltà massima e attrezzi da evitare. */
  difficoltaMax: DifficoltaMassima;
  senzaAttrezzi: Attrezzo[];
}

export const RICHIESTA_VUOTA: Richiesta = {
  dichiarati: [],
  base: [],
  staseraManca: [],
  tempoMax: null,
  portata: null,
  esclusi: [],
  restrizioni: [],
  difficoltaMax: null,
  senzaAttrezzi: [],
};

export interface Risultato {
  ricetta: RicettaRicerca;
  /** Ingredienti essenziali mancanti (variante della ricetta); `stasera` = sarebbe in base fissa ma stasera manca. */
  mancanti: { variantId: number; nome: string; stasera: boolean }[];
  /** Righe coperte da un'altra variante della stessa famiglia [§11.2.3]. */
  variantiDiverse: { chiesto: string; disponibile: string }[];
  /** Facoltativi da omettere per rispettare restrizioni o esclusioni [D62]. */
  ometti: string[];
}

export interface Esito {
  fattibili: Risultato[];
  mancaQualcosa: Risultato[];
}

/** Ciò che è disponibile: varianti, famiglie dichiarate in forma generica, famiglie con almeno una variante [§11.1]. */
function disponibilita(varianti: number[], catalogo: Map<number, IngredienteRicerca>) {
  const ids = new Set(varianti);
  const famiglieGeneriche = new Set<number>();
  const perFamiglia = new Map<number, string[]>();
  for (const id of ids) {
    const i = catalogo.get(id);
    if (!i) continue;
    if (i.generica) famiglieGeneriche.add(i.familyId);
    perFamiglia.set(i.familyId, [...(perFamiglia.get(i.familyId) ?? []), i.nome]);
  }
  return { ids, famiglieGeneriche, perFamiglia };
}

type Copertura = { tipo: "coperta" } | { tipo: "diversa"; disponibile: string } | { tipo: "mancante" };

function copertura(i: IngredienteRicerca, d: ReturnType<typeof disponibilita>): Copertura {
  if (d.ids.has(i.variantId) || d.famiglieGeneriche.has(i.familyId)) return { tipo: "coperta" };
  const altre = d.perFamiglia.get(i.familyId);
  if (!altre) return { tipo: "mancante" };
  // La ricetta chiede solo la famiglia ("olio"): va bene qualsiasi variante, senza avviso [D91].
  return i.generica ? { tipo: "coperta" } : { tipo: "diversa", disponibile: altre[0] };
}

/** Variante esclusa: direttamente, o perché è esclusa la sua famiglia (escludendo la generica) [D64]. */
function esclusa(i: IngredienteRicerca, esclusi: Set<number>, famiglieEscluse: Set<number>): boolean {
  return esclusi.has(i.variantId) || famiglieEscluse.has(i.familyId);
}

/** Esegue la ricerca: risultati raggruppati e ordinati [§11.3–11.4, D63]. */
export function cerca(ricette: RicettaRicerca[], catalogo: Map<number, IngredienteRicerca>, r: Richiesta): Esito {
  const manca = new Set(r.staseraManca);
  const disp = disponibilita([...r.dichiarati, ...r.base].filter((id) => !manca.has(id)), catalogo);
  const senzaManca = disponibilita([...r.dichiarati, ...r.base], catalogo);
  const esclusi = new Set(r.esclusi);
  const famiglieEscluse = new Set(r.esclusi.map((id) => catalogo.get(id)).filter((i) => i?.generica).map((i) => i!.familyId));
  const vietate = r.restrizioni.map((x) => PROPRIETA_VIETATA[x]);

  const risultati: Risultato[] = [];
  for (const ricetta of ricette) {
    if (r.portata !== null && ricetta.portata !== r.portata) continue;
    if (r.tempoMax !== null && (ricetta.tempoTotaleMin === null || ricetta.tempoTotaleMin > r.tempoMax)) continue;
    if (!passaDifficoltaAttrezzi(ricetta, r)) continue;

    const mancanti: Risultato["mancanti"] = [];
    const variantiDiverse: Risultato["variantiDiverse"] = [];
    const ometti: string[] = [];
    let scartata = false;

    for (const riga of ricetta.righe) {
      const i = catalogo.get(riga.variantId);
      if (!i) continue;
      const vietata = vietate.some((p) => i.proprieta[p]) || esclusa(i, esclusi, famiglieEscluse);
      if (riga.facoltativo) {
        // I facoltativi non mancano mai [§11.3]; se violano una restrizione si omettono [D62].
        if (vietata && !ometti.includes(i.nome)) ometti.push(i.nome);
        continue;
      }
      if (vietata) {
        scartata = true;
        break;
      }
      const c = copertura(i, disp);
      if (c.tipo === "mancante") {
        if (!mancanti.some((m) => m.nome === i.nome)) mancanti.push({ variantId: i.variantId, nome: i.nome, stasera: copertura(i, senzaManca).tipo !== "mancante" });
      } else if (c.tipo === "diversa" && !variantiDiverse.some((v) => v.chiesto === i.nome)) {
        variantiDiverse.push({ chiesto: i.nome, disponibile: c.disponibile });
      }
    }
    if (scartata || mancanti.length > 2) continue;
    risultati.push({ ricetta, mancanti, variantiDiverse, ometti });
  }

  // Meno mancanti, poi preferite, poi tempo totale crescente (senza tempo in fondo), poi titolo [D63].
  risultati.sort(
    (a, b) =>
      a.mancanti.length - b.mancanti.length ||
      Number(b.ricetta.preferito) - Number(a.ricetta.preferito) ||
      (a.ricetta.tempoTotaleMin ?? Infinity) - (b.ricetta.tempoTotaleMin ?? Infinity) ||
      a.ricetta.titolo.localeCompare(b.ricetta.titolo, "it"),
  );
  return {
    fattibili: risultati.filter((x) => x.mancanti.length === 0),
    mancaQualcosa: risultati.filter((x) => x.mancanti.length > 0),
  };
}
