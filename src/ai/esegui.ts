import type { z } from "zod";
import { prezziDi } from "./config";
import { calcolaCosto } from "./costo";
import { ErroreIA, type Compito, type Fornitore, type Immagine, type Ragionamento, type RegistrazioneUso } from "./tipi";

export interface Esecuzione<T> {
  fornitore: Fornitore;
  compito: Compito;
  istruzioni: string;
  messaggio: string;
  /** Immagini allegate (fase 9): si rimandano anche nel secondo tentativo. */
  immagini?: Immagine[];
  schema: z.ZodType<T>;
  /** Regole di contenuto (domain/regole.ts): elenco vuoto = risposta valida. */
  problemi: (dati: T) => string[];
  ragionamento: Ragionamento;
  registra: (r: RegistrazioneUso) => Promise<void>;
}

export interface Risultato<T> {
  dati: T;
  modello: string;
  tentativi: number;
  costoUsd: number;
}

/** Converte il testo della risposta e lo controlla: prima la forma, poi il contenuto. */
export function controllaRisposta<T>(testo: string, schema: z.ZodType<T>, problemi: (dati: T) => string[]) {
  let json: unknown;
  try {
    json = JSON.parse(testo);
  } catch {
    return { problemi: ["la risposta non è JSON valido"] };
  }
  const esito = schema.safeParse(json);
  if (!esito.success) {
    return { problemi: esito.error.issues.map((i) => `${i.path.join(".") || "risposta"}: ${i.message}`) };
  }
  return { dati: esito.data, problemi: problemi(esito.data) };
}

const MAX_TENTATIVI = 2; // una risposta non valida si ritenta una volta (ARCHITETTURA §4.3)

/**
 * Esegue un compito: chiama il fornitore, controlla la risposta, ritenta una
 * volta segnalando i problemi, registra ogni chiamata in ai_usage.
 */
export async function eseguiCompito<T>(e: Esecuzione<T>): Promise<Risultato<T>> {
  let messaggio = e.messaggio;
  let costoTotale = 0;
  let ultimiProblemi: string[] = [];

  for (let tentativo = 1; tentativo <= MAX_TENTATIVI; tentativo++) {
    const inizio = Date.now();
    let risposta;
    try {
      risposta = await e.fornitore.chiama({
        istruzioni: e.istruzioni,
        messaggio,
        immagini: e.immagini,
        schema: e.schema,
        nomeSchema: e.compito,
        ragionamento: e.ragionamento,
      });
    } catch (errore) {
      await e.registra({
        compito: e.compito,
        fornitore: e.fornitore.nome,
        modello: e.fornitore.modello,
        tentativo,
        esito: "errore",
        uso: { ingresso: 0, ingressoCache: 0, uscita: 0 },
        costoUsd: 0,
        durataMs: Date.now() - inizio,
      });
      if (errore instanceof ErroreIA) throw errore;
      throw new ErroreIA(`Servizio IA non disponibile: ${(errore as Error).message}`, "non_disponibile");
    }

    const costoUsd = calcolaCosto(risposta.uso, prezziDi(risposta.modello));
    costoTotale += Number.isNaN(costoUsd) ? 0 : costoUsd;
    const controllo = controllaRisposta(risposta.testo, e.schema, e.problemi);
    const valida = controllo.dati !== undefined && controllo.problemi.length === 0;

    await e.registra({
      compito: e.compito,
      fornitore: e.fornitore.nome,
      modello: risposta.modello,
      tentativo,
      esito: valida ? "ok" : "non_valida",
      uso: risposta.uso,
      costoUsd,
      durataMs: Date.now() - inizio,
    });

    if (valida) {
      return { dati: controllo.dati as T, modello: risposta.modello, tentativi: tentativo, costoUsd: costoTotale };
    }

    ultimiProblemi = controllo.problemi;
    messaggio =
      `${e.messaggio}\n\n---\nUna risposta precedente a questa richiesta aveva questi problemi; ` +
      `rispondi di nuovo evitandoli:\n- ${ultimiProblemi.join("\n- ")}`;
  }

  throw new ErroreIA("L'IA ha restituito una risposta non valida", "risposta_non_valida", ultimiProblemi);
}
