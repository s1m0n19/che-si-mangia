/**
 * Funzioni pubbliche del modulo IA (ARCHITETTURA §4.3): l'unico punto da cui
 * il resto dell'app usa l'IA. Il fornitore si sceglie da configurazione.
 */
import { ElencoCategoria, normalizzaElenco, problemiElenco } from "@/domain/ingredienti";
import { Idee, RicettaStrutturata, Ricetta, Variante } from "@/domain/ricetta";
import { problemiIdee, problemiRicetta, problemiStrutturata, problemiVariante } from "@/domain/regole";
import { fornitorePredefinito, RAGIONAMENTO } from "./config";
import { eseguiCompito } from "./esegui";
import { fornitoreAnthropic } from "./fornitori/anthropic";
import { fornitoreOpenAI } from "./fornitori/openai";
import {
  promptCreaVariante,
  promptGeneraRicetta,
  promptProponiIdee,
  promptStrutturaRicetta,
  type Contesto,
  type Filtri,
} from "./istruzioni";
import { promptElencoIngredienti } from "./istruzioni-ingredienti";
import { registraUso } from "./registro";
import type { Fornitore, NomeFornitore, RegistrazioneUso } from "./tipi";

export { ErroreIA } from "./tipi";
export type { Contesto, Filtri, Restrizione } from "./istruzioni";

export interface Opzioni {
  /** Fornitore da usare al posto di quello predefinito (es. nella prova). */
  fornitore?: NomeFornitore | Fornitore;
  registra?: (r: RegistrazioneUso) => Promise<void>;
}

function scegli(o: Opzioni): Fornitore {
  const f = o.fornitore ?? fornitorePredefinito();
  if (typeof f !== "string") return f;
  return f === "anthropic" ? fornitoreAnthropic() : fornitoreOpenAI();
}

export function strutturaRicetta(testo: string, nomiInArchivio: string[] = [], o: Opzioni = {}) {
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

export function proponiIdee(contesto: Contesto, filtri: Filtri, ideeDaEvitare: string[] = [], o: Opzioni = {}) {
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

export function generaRicetta(contesto: Contesto, filtri: Filtri, idea: string, o: Opzioni = {}) {
  return eseguiCompito({
    ...promptGeneraRicetta(contesto, filtri, idea),
    fornitore: scegli(o),
    compito: "generaRicetta",
    schema: Ricetta,
    problemi: problemiRicetta,
    ragionamento: RAGIONAMENTO.generaRicetta,
    registra: o.registra ?? registraUso,
  });
}

export function creaVariante(contesto: Contesto, ricetta: Ricetta, richiesta: string, o: Opzioni = {}) {
  return eseguiCompito({
    ...promptCreaVariante(contesto, ricetta, richiesta),
    fornitore: scegli(o),
    compito: "creaVariante",
    schema: Variante,
    problemi: problemiVariante,
    ragionamento: RAGIONAMENTO.creaVariante,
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
