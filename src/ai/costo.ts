import type { Prezzi } from "./config";
import type { Uso } from "./tipi";

/** Costo stimato in dollari di una chiamata. Senza prezzi noti restituisce NaN. */
export function calcolaCosto(uso: Uso, prezzi: Prezzi | undefined): number {
  if (!prezzi) return Number.NaN;
  return (uso.ingresso * prezzi.ingresso + uso.ingressoCache * prezzi.ingressoCache + uso.uscita * prezzi.uscita) / 1_000_000;
}
