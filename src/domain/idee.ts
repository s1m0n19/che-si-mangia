/**
 * Idee dell'IA e "Idee recenti" (SPEC §6.4, RF-30…33, RF-36, D26, D56, D69). Logica pura, con test:
 * parametri della richiesta, idee da evitare con "Altre idee", scadenza a 7 giorni, voci della cronologia.
 */
import { FUSO_ORARIO, giornoDi } from "./cucina";
import type { Proprieta4 } from "./gestione-ingredienti";
import { NOMI_PORTATE } from "./formato";
import { NOMI_RESTRIZIONI, type Restrizione } from "./ricerca";
import { NOMI_DIFFICOLTA_MASSIMA, type DifficoltaMassima } from "./filtri";
import type { Attrezzo, ClassificazioneIngrediente, Idea, Portata, Ricetta } from "./ricetta";
import { normalizzaNome } from "./testo";

/** Le idee non salvate restano 7 giorni [D56]. */
export const GIORNI_IDEE = 7;
/** Persone per cui si chiede la ricetta quando il filtro non è impostato. */
export const PERSONE_PREDEFINITE = 4;
/** Titoli già visti mandati con "Altre idee": bastano gli ultimi, per non allungare la richiesta. */
export const MASSIMO_DA_EVITARE = 30;

const GIORNO_MS = 24 * 60 * 60 * 1000;

/** Tutto ciò che serve per ripetere la richiesta o generare la ricetta di un'idea: nomi, non id. */
export interface ParametriIdee {
  contesto: { baseFissa: string[]; stile: string };
  filtri: {
    ingredienti: string[];
    persone: number;
    restrizioni: Restrizione[];
    esclusioni: string[];
    tempoMaxMin: number | null;
    portata: Portata | null;
    richiestaLibera: string | null;
    /** Fase 9; assenti nelle richieste salvate prima. */
    difficoltaMax?: DifficoltaMassima;
    senzaAttrezzi?: Attrezzo[];
  };
  /** Titoli da non riproporre ("Altre idee", D69). */
  evita: string[];
}

/** Ricetta completa generata da un'idea (passo 4); `salvataCome` è l'id in archivio dopo il salvataggio. */
export interface RicettaGenerata {
  ricetta: Ricetta;
  classificazione: ClassificazioneIngrediente[];
  salvataCome: number | null;
}

export interface RichiestaIdee {
  id: number;
  creataIl: Date;
  parametri: ParametriIdee;
  idee: Idea[];
  /** Per posizione dell'idea ("0", "1", …). */
  ricette: Record<string, RicettaGenerata>;
}

/** Titoli da evitare con "Altre idee": quelli già evitati più le idee appena viste, senza doppioni. */
export function ideeDaEvitare(evitate: string[], viste: Idea[]): string[] {
  const tutte = [...evitate, ...viste.map((i) => i.titolo.trim())].filter(Boolean);
  const uniche = tutte.filter((t, i) => tutte.findIndex((x) => x.toLocaleLowerCase("it") === t.toLocaleLowerCase("it")) === i);
  return uniche.slice(-MASSIMO_DA_EVITARE);
}

/** Riassunto di una richiesta per la cronologia: "zucchine, ricotta · senza glutine · «leggero»". */
export function descriviRichiesta(p: ParametriIdee): string {
  const f = p.filtri;
  const parti = [
    f.ingredienti.length ? f.ingredienti.join(", ") : null,
    ...f.restrizioni.map((r) => NOMI_RESTRIZIONI[r]),
    f.esclusioni.length ? `senza ${f.esclusioni.join(", ")}` : null,
    f.tempoMaxMin ? `entro ${f.tempoMaxMin} min` : null,
    f.portata ? NOMI_PORTATE[f.portata].toLocaleLowerCase("it") : null,
    f.difficoltaMax ? NOMI_DIFFICOLTA_MASSIMA[f.difficoltaMax].toLocaleLowerCase("it") : null,
    f.senzaAttrezzi?.length ? `senza ${f.senzaAttrezzi.join(", ")}` : null,
    f.richiestaLibera ? `«${f.richiestaLibera}»` : null,
  ].filter(Boolean);
  return parti.length ? parti.join(" · ") : "senza ingredienti";
}

function giorniTra(prima: Date, dopo: Date): number {
  return Math.round((Date.parse(giornoDi(dopo)) - Date.parse(giornoDi(prima))) / GIORNO_MS);
}

const GIORNI_SETTIMANA = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];

/** "Oggi", "Ieri" o il giorno della settimana (le idee hanno al massimo 7 giorni), nel fuso di Roma. */
export function etichettaGiorno(istante: Date, adesso: Date): string {
  const d = giorniTra(istante, adesso);
  if (d <= 0) return "Oggi";
  if (d === 1) return "Ieri";
  return GIORNI_SETTIMANA[new Date(`${giornoDi(istante)}T12:00:00Z`).getUTCDay()];
}

export function scaduta(creataIl: Date, adesso: Date): boolean {
  return adesso.getTime() - creataIl.getTime() >= GIORNI_IDEE * GIORNO_MS;
}

/** Avviso per le richieste vicine alla cancellazione (ultimi 2 giorni); altrimenti null. */
export function avvisoScadenza(creataIl: Date, adesso: Date): string | null {
  const restano = creataIl.getTime() + GIORNI_IDEE * GIORNO_MS - adesso.getTime();
  if (restano <= 0) return null;
  if (restano <= GIORNO_MS) return "Scade entro 24 ore";
  if (restano <= 2 * GIORNO_MS) return "Scade tra 2 giorni";
  return null;
}

export interface VoceRecente {
  indice: number;
  idea: Idea;
  pronta: boolean;
}

/** Idee di una richiesta ancora in cronologia: le salvate escono [D56], quelle con la ricetta pronta vanno prima. */
export function vociRecenti(r: Pick<RichiestaIdee, "idee" | "ricette">): VoceRecente[] {
  const voci = r.idee
    .map((idea, indice) => ({ indice, idea, generata: r.ricette[String(indice)] }))
    .filter((v) => !v.generata?.salvataCome)
    .map(({ indice, idea, generata }) => ({ indice, idea, pronta: Boolean(generata) }));
  return [...voci.filter((v) => v.pronta), ...voci.filter((v) => !v.pronta)];
}

/** Numero di idee in "Idee recenti" (per il pulsante in "Cosa cucino?"). */
export function contaIdeeRecenti(richieste: Pick<RichiestaIdee, "idee" | "ricette" | "creataIl">[], adesso: Date): number {
  return richieste.filter((r) => !scaduta(r.creataIl, adesso)).reduce((n, r) => n + vociRecenti(r).length, 0);
}

/** Fino a quando resta in "Idee recenti": "11 dicembre". */
export function dataScadenza(creataIl: Date): string {
  return new Intl.DateTimeFormat("it-IT", { timeZone: FUSO_ORARIO, day: "numeric", month: "long" }).format(new Date(creataIl.getTime() + GIORNI_IDEE * GIORNO_MS));
}

/** Testo dell'idea per la generazione della ricetta: titolo e descrizione. */
export function testoIdea(idea: Idea): string {
  return `${idea.titolo} — ${idea.descrizione}`;
}

/**
 * Proprietà di ogni riga di una ricetta generata, dalla classificazione dell'IA (per i facoltativi da
 * omettere con le restrizioni, RF-46). Se manca la classificazione si assume il caso più restrittivo.
 */
export function proprietaDaClassificazione(ricetta: Ricetta, classificazione: ClassificazioneIngrediente[]): Proprieta4[] {
  const per = new Map(classificazione.map((c) => [normalizzaNome(c.ingrediente), c]));
  return ricetta.ingredienti.map((r) => {
    const c = per.get(normalizzaNome(r.ingrediente));
    return c
      ? { glutine: c.glutine, lattosio: c.lattosio, carnePesce: c.carnePesce, origineAnimale: c.origineAnimale }
      : { glutine: true, lattosio: true, carnePesce: true, origineAnimale: true };
  });
}

/** Posizione di un'idea dall'indirizzo (`/idee/[id]/[n]`), o null se non valida. */
export function posizioneIdea(p: { id: string; n: string }): { id: number; indice: number } | null {
  const id = Number(p.id);
  const indice = Number(p.n);
  return Number.isInteger(id) && id > 0 && Number.isInteger(indice) && indice >= 0 && indice <= 9 ? { id, indice } : null;
}
