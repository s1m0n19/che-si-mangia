/**
 * Configurazione dell'IA: modelli, prezzi e livello di ragionamento.
 * Prezzi in dollari per milione di token, fascia standard (verificati il 2026-11-25,
 * docs/progettazione/fase-0b.md §1). Aggiornarli qui quando cambiano.
 */
import type { Compito, NomeFornitore, Ragionamento } from "./tipi";

export interface Prezzi {
  ingresso: number;
  ingressoCache: number;
  uscita: number;
}

export const MODELLI: Record<NomeFornitore, { modello: string; prezzi: Prezzi }> = {
  openai: { modello: "gpt-6.2-sol", prezzi: { ingresso: 2, ingressoCache: 0.1, uscita: 10 } },
  anthropic: { modello: "claude-sonnet-5-5", prezzi: { ingresso: 2, ingressoCache: 0.1, uscita: 10 } },
};

/** Prezzi dei modelli che possono rispondere al posto di quello scelto (ripiego). */
export const PREZZI_ALTRI_MODELLI: Record<string, Prezzi> = {
  "claude-sonnet-5": { ingresso: 2, ingressoCache: 0.2, uscita: 10 },
};

/** Stesso livello per entrambi i fornitori: la prova confronta a parità di impostazioni. */
export const RAGIONAMENTO: Record<Compito, Ragionamento> = {
  strutturaRicetta: "medium",
  proponiIdee: "high",
  generaRicetta: "high",
  creaVariante: "high",
};

/** Fornitore predefinito: variabile AI_FORNITORE, altrimenti OpenAI [D80]. */
export function fornitorePredefinito(): NomeFornitore {
  return process.env.AI_FORNITORE === "anthropic" ? "anthropic" : "openai";
}

export function prezziDi(modello: string): Prezzi | undefined {
  return Object.values(MODELLI).find((m) => m.modello === modello)?.prezzi ?? PREZZI_ALTRI_MODELLI[modello];
}
