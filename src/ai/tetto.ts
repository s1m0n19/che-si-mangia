/**
 * Controllo del tetto di spesa prima di ogni chiamata (ARCHITETTURA §4.3, D53, D93).
 */
import { statoTetto, type StatoTetto } from "@/domain/tetto";
import { TETTO } from "./config";
import { ErroreIA } from "./tipi";

export function statoDaSpesa(spesaUsd: number): StatoTetto {
  return statoTetto(spesaUsd, TETTO);
}

/** Lancia ErroreIA("tetto_raggiunto") se la spesa del mese ha raggiunto il tetto. */
export function controllaTetto(spesaUsd: number): void {
  if (statoDaSpesa(spesaUsd).livello === "bloccato") {
    throw new ErroreIA("Tetto di spesa IA del mese raggiunto", "tetto_raggiunto");
  }
}
