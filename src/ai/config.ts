/**
 * Configurazione dell'IA: fornitore, modello, prezzi e livello di ragionamento.
 *
 * Cambiare fornitore o modello NON richiede modifiche al codice (D88):
 * - AI_FORNITORE = "openai" (predefinito) | "anthropic"
 * - AI_MODELLO   = uno dei modelli in PREZZI (facoltativo; altrimenti il predefinito del fornitore)
 * Per un modello nuovo basta aggiungere qui il suo prezzo.
 *
 * Prezzi in dollari per milione di token, fascia standard (verificati il 2026-11-25,
 * docs/progettazione/fase-0b.md §1). Aggiornarli qui quando cambiano.
 */
import type { Compito, NomeFornitore, Ragionamento } from "./tipi";

/** Variabili d'ambiente lette dalla configurazione. */
type Ambiente = Record<string, string | undefined>;

export interface Prezzi {
  ingresso: number;
  ingressoCache: number;
  uscita: number;
}

/** Modelli noti, con fornitore e prezzi. */
export const PREZZI: Record<string, Prezzi & { fornitore: NomeFornitore }> = {
  "gpt-6.2-sol": { fornitore: "openai", ingresso: 2, ingressoCache: 0.1, uscita: 10 },
  "gpt-6.2-astra": { fornitore: "openai", ingresso: 8, ingressoCache: 0.4, uscita: 40 },
  "gpt-6.1-terra": { fornitore: "openai", ingresso: 1, ingressoCache: 0.05, uscita: 5 },
  "claude-sonnet-5-5": { fornitore: "anthropic", ingresso: 2, ingressoCache: 0.1, uscita: 10 },
  "claude-opus-5-5": { fornitore: "anthropic", ingresso: 4, ingressoCache: 0.2, uscita: 20 },
  "claude-haiku-5-5": { fornitore: "anthropic", ingresso: 0.1, ingressoCache: 0.01, uscita: 0.5 },
  // Può rispondere al posto di claude-sonnet-5-5 in caso di ripiego lato server.
  "claude-sonnet-5": { fornitore: "anthropic", ingresso: 2, ingressoCache: 0.2, uscita: 10 },
};

/** Modello predefinito di ciascun fornitore (scelti con la prova di fase 0b, D81). */
export const MODELLO_PREDEFINITO: Record<NomeFornitore, string> = {
  openai: "gpt-6.2-sol",
  anthropic: "claude-sonnet-5-5",
};

/** Stesso livello per entrambi i fornitori: la prova ha confrontato a parità di impostazioni. */
export const RAGIONAMENTO: Record<Compito, Ragionamento> = {
  strutturaRicetta: "medium",
  proponiIdee: "high",
  generaRicetta: "high",
  creaVariante: "high",
  // Un consiglio veloce mentre si cucina: basta un ragionamento medio.
  proponiSostituzioni: "medium",
  classificaRicette: "medium",
  strutturaDaFoto: "medium",
  // Abbinare poche parole ai nomi dell'elenco: basta il ragionamento più leggero.
  riconosciIngredienti: "low",
  generaElencoIngredienti: "medium",
};

/** Fornitore predefinito: variabile AI_FORNITORE, altrimenti OpenAI [D88]. */
export function fornitorePredefinito(env: Ambiente = process.env): NomeFornitore {
  return env.AI_FORNITORE === "anthropic" ? "anthropic" : "openai";
}

/**
 * Modello da usare per un fornitore: AI_MODELLO se è un modello noto di quel
 * fornitore, altrimenti il predefinito.
 */
export function modelloDi(fornitore: NomeFornitore, env: Ambiente = process.env): string {
  const scelto = env.AI_MODELLO;
  if (scelto && PREZZI[scelto]?.fornitore === fornitore) return scelto;
  if (scelto && fornitore === fornitorePredefinito(env)) {
    console.warn(`AI_MODELLO "${scelto}" non è un modello noto di ${fornitore}: uso ${MODELLO_PREDEFINITO[fornitore]}`);
  }
  return MODELLO_PREDEFINITO[fornitore];
}

export function prezziDi(modello: string): Prezzi | undefined {
  return PREZZI[modello];
}

/**
 * Tetto di spesa mensile [D53, D59, D93]: 3 € al mese, avviso all'80%, blocco al 100%.
 * I costi in ai_usage sono in dollari: il cambio è una stima prudente, da aggiornare se cambia molto.
 */
export const TETTO = { tettoEur: 3, cambioEurPerUsd: 0.95, sogliaAvviso: 0.8 } as const;
