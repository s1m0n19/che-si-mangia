import type { z } from "zod";

export type NomeFornitore = "openai" | "anthropic";
export type Compito = "strutturaRicetta" | "proponiIdee" | "generaRicetta" | "creaVariante" | "proponiSostituzioni" | "classificaRicette" | "strutturaDaFoto" | "riconosciIngredienti" | "generaElencoIngredienti";
export type Ragionamento = "low" | "medium" | "high";

/** Token di una chiamata, normalizzati: `ingresso` esclude quelli letti dalla cache. */
export interface Uso {
  ingresso: number;
  ingressoCache: number;
  uscita: number;
}

/** Immagine allegata al messaggio (fase 9, "Da foto o screenshot"): mai salvata. */
export interface Immagine {
  tipo: "image/jpeg" | "image/png" | "image/webp";
  base64: string;
}

export interface RichiestaFornitore {
  istruzioni: string;
  messaggio: string;
  /** Immagini da leggere insieme al messaggio, nell'ordine dato. */
  immagini?: Immagine[];
  schema: z.ZodType;
  nomeSchema: string;
  ragionamento: Ragionamento;
}

export interface RispostaFornitore {
  testo: string;
  uso: Uso;
  /** Modello che ha effettivamente risposto (può differire in caso di ripiego). */
  modello: string;
}

/** Unico punto di contatto con un fornitore IA (ARCHITETTURA §4.3, D54). */
export interface Fornitore {
  nome: NomeFornitore;
  modello: string;
  chiama(richiesta: RichiestaFornitore): Promise<RispostaFornitore>;
}

/** Una riga di `ai_usage`. */
export interface RegistrazioneUso {
  compito: Compito;
  fornitore: NomeFornitore;
  modello: string;
  tentativo: number;
  esito: "ok" | "non_valida" | "errore";
  uso: Uso;
  costoUsd: number;
  durataMs: number;
}

export class ErroreIA extends Error {
  constructor(
    message: string,
    readonly motivo: "non_disponibile" | "risposta_non_valida" | "tetto_raggiunto",
    readonly problemi: string[] = [],
  ) {
    super(message);
    this.name = "ErroreIA";
  }
}
