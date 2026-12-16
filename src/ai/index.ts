/**
 * Funzioni pubbliche del modulo IA (ARCHITETTURA §4.3): l'unico punto da cui
 * il resto dell'app usa l'IA. Il fornitore si sceglie da configurazione.
 */
import { ElencoCategoria, normalizzaElenco, problemiElenco } from "@/domain/ingredienti";
import { ClassificazioneRicette, Idee, IngredientiRiconosciuti, RicettaStrutturata, Ricetta, Sostituzioni, Variante } from "@/domain/ricetta";
import { problemiClassificazioneRicette, problemiIdee, problemiIngredientiRiconosciuti, problemiSostituzioni, problemiStrutturata, problemiVariante } from "@/domain/regole";
import { fornitorePredefinito, RAGIONAMENTO } from "./config";
import { eseguiCompito } from "./esegui";
import { fornitoreAnthropic } from "./fornitori/anthropic";
import { fornitoreOpenAI } from "./fornitori/openai";
import {
  promptClassificaRicette,
  promptCreaVariante,
  promptGeneraRicetta,
  promptProponiIdee,
  promptProponiSostituzioni,
  promptRiconosciIngredienti,
  promptStrutturaDaFoto,
  promptStrutturaRicetta,
  type Contesto,
  type Filtri,
  type RicettaDaClassificare,
  type Restrizione,
} from "./istruzioni";
import { promptElencoIngredienti } from "./istruzioni-ingredienti";
import { registraUso, spesaDelMeseUsd, tettoImpostatoEur } from "./registro";
import { quandoRiapre } from "@/domain/tetto";
import { normalizzaNome } from "@/domain/testo";
import { controllaTetto, statoDaSpesa } from "./tetto";
import type { Fornitore, Immagine, NomeFornitore, RegistrazioneUso } from "./tipi";

export { ErroreIA } from "./tipi";
export type { Immagine } from "./tipi";
export type { Contesto, Filtri, Restrizione, RicettaDaClassificare } from "./istruzioni";

export interface Opzioni {
  /** Fornitore da usare al posto di quello predefinito (es. nella prova). */
  fornitore?: NomeFornitore | Fornitore;
  registra?: (r: RegistrazioneUso) => Promise<void>;
  /** Spesa del mese in dollari, per il tetto [D93]; predefinita: somma di ai_usage. */
  spesaDelMese?: () => Promise<number>;
  /** Tetto in euro [D99]; predefinito: quello delle impostazioni. */
  tetto?: () => Promise<number>;
}

/** Controlla il tetto di spesa prima di chiamare il fornitore. */
async function primaDiChiamare(o: Opzioni): Promise<void> {
  const [spesa, tetto] = await Promise.all([(o.spesaDelMese ?? spesaDelMeseUsd)(), (o.tetto ?? tettoImpostatoEur)()]);
  controllaTetto(spesa, tetto);
}

function scegli(o: Opzioni): Fornitore {
  const f = o.fornitore ?? fornitorePredefinito();
  if (typeof f !== "string") return f;
  return f === "anthropic" ? fornitoreAnthropic() : fornitoreOpenAI();
}

export async function strutturaRicetta(testo: string, nomiInArchivio: string[] = [], o: Opzioni = {}) {
  await primaDiChiamare(o);
  return eseguiCompito({
    ...promptStrutturaRicetta(testo, nomiInArchivio),
    fornitore: scegli(o),
    compito: "strutturaRicetta",
    schema: RicettaStrutturata,
    problemi: problemiStrutturata,
    ragionamento: RAGIONAMENTO.strutturaRicetta,
    registra: o.registra ?? registraUso,
  });
}

/** Ricetta da foto o screenshot (fase 9): fino a 5 immagini della stessa ricetta, mai salvate. */
export async function strutturaDaFoto(immagini: Immagine[], nota = "", nomiInArchivio: string[] = [], o: Opzioni = {}) {
  await primaDiChiamare(o);
  return eseguiCompito({
    ...promptStrutturaDaFoto(nota, immagini.length, nomiInArchivio),
    immagini,
    fornitore: scegli(o),
    compito: "strutturaDaFoto",
    schema: RicettaStrutturata,
    problemi: problemiStrutturata,
    ragionamento: RAGIONAMENTO.strutturaDaFoto,
    registra: o.registra ?? registraUso,
  });
}

export async function proponiIdee(contesto: Contesto, filtri: Filtri, ideeDaEvitare: string[] = [], o: Opzioni = {}) {
  await primaDiChiamare(o);
  return eseguiCompito({
    ...promptProponiIdee(contesto, filtri, ideeDaEvitare),
    fornitore: scegli(o),
    compito: "proponiIdee",
    schema: Idee,
    problemi: problemiIdee,
    ragionamento: RAGIONAMENTO.proponiIdee,
    registra: o.registra ?? registraUso,
  });
}

/** Ricetta completa da un'idea [RF-31], con la classificazione degli ingredienti per il riepilogo dei nuovi [D95]. */
export async function generaRicetta(contesto: Contesto, filtri: Filtri, idea: string, nomiInArchivio: string[] = [], o: Opzioni = {}) {
  await primaDiChiamare(o);
  return eseguiCompito({
    ...promptGeneraRicetta(contesto, filtri, idea, nomiInArchivio),
    fornitore: scegli(o),
    compito: "generaRicetta",
    schema: RicettaStrutturata,
    problemi: problemiStrutturata,
    ragionamento: RAGIONAMENTO.generaRicetta,
    registra: o.registra ?? registraUso,
  });
}

/** Variante di una ricetta [RF-34], con la classificazione degli ingredienti per il riepilogo dei nuovi [D95]. */
export async function creaVariante(contesto: Contesto, ricetta: Ricetta, richiesta: string, nomiInArchivio: string[] = [], o: Opzioni = {}) {
  await primaDiChiamare(o);
  return eseguiCompito({
    ...promptCreaVariante(contesto, ricetta, richiesta, nomiInArchivio),
    fornitore: scegli(o),
    compito: "creaVariante",
    schema: Variante,
    problemi: problemiVariante,
    ragionamento: RAGIONAMENTO.creaVariante,
    registra: o.registra ?? registraUso,
  });
}

/** Alternative a un ingrediente che manca (fase 8): un consiglio, la ricetta non cambia. */
export async function proponiSostituzioni(contesto: Contesto, ricetta: Ricetta, mancante: string, restrizioni: Restrizione[] = [], o: Opzioni = {}) {
  await primaDiChiamare(o);
  return eseguiCompito({
    ...promptProponiSostituzioni(contesto, ricetta, mancante, restrizioni),
    fornitore: scegli(o),
    compito: "proponiSostituzioni",
    schema: Sostituzioni,
    problemi: (s) => problemiSostituzioni(s, mancante),
    ragionamento: RAGIONAMENTO.proponiSostituzioni,
    registra: o.registra ?? registraUso,
  });
}

/** Difficoltà e attrezzi per ricette già in archivio (fase 9), a gruppi: si salvano solo dopo la conferma. */
export async function classificaRicette(ricette: RicettaDaClassificare[], o: Opzioni = {}) {
  await primaDiChiamare(o);
  const ids = ricette.map((r) => r.id);
  return eseguiCompito({
    ...promptClassificaRicette(ricette),
    fornitore: scegli(o),
    compito: "classificaRicette",
    schema: ClassificazioneRicette,
    problemi: (c) => problemiClassificazioneRicette(c, ids),
    ragionamento: RAGIONAMENTO.classificaRicette,
    registra: o.registra ?? registraUso,
  });
}

/** Ingredienti a parole: abbina all'elenco i pezzi di testo che il dispositivo non ha riconosciuto. */
export async function riconosciIngredienti(testi: string[], nomi: string[], o: Opzioni = {}) {
  await primaDiChiamare(o);
  const ammessi = new Set(nomi.map(normalizzaNome));
  return eseguiCompito({
    ...promptRiconosciIngredienti(testi, nomi),
    fornitore: scegli(o),
    compito: "riconosciIngredienti",
    schema: IngredientiRiconosciuti,
    problemi: (r) => problemiIngredientiRiconosciuti(r, testi, ammessi),
    ragionamento: RAGIONAMENTO.riconosciIngredienti,
    registra: o.registra ?? registraUso,
  });
}

/**
 * Genera l'elenco degli ingredienti di una categoria (fase 0c, D55).
 * `nomiPresenti` (categorie già generate) va nel messaggio perché non li ripeta;
 * i doppioni tra categorie si controllano a parte, così una categoria non va persa.
 */
export async function generaElencoIngredienti(
  categoria: string,
  varianti: number,
  nomiPresenti: string[],
  o: Opzioni = {},
) {
  const r = await eseguiCompito({
    ...promptElencoIngredienti(categoria, varianti, nomiPresenti),
    fornitore: scegli(o),
    compito: "generaElencoIngredienti",
    schema: ElencoCategoria,
    problemi: (e) => problemiElenco(normalizzaElenco(e)),
    ragionamento: RAGIONAMENTO.generaElencoIngredienti,
    registra: o.registra ?? registraUso,
  });
  return { ...r, dati: normalizzaElenco(r.dati) };
}

/** Stato del tetto di spesa del mese, per l'interfaccia (avviso all'80%, blocco al 100%) [D93]. */
export async function statoTettoDelMese() {
  const adesso = new Date();
  const [spesa, tetto] = await Promise.all([spesaDelMeseUsd(adesso), tettoImpostatoEur()]);
  return { ...statoDaSpesa(spesa, tetto), riapre: quandoRiapre(adesso) };
}
