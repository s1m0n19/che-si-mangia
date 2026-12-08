/**
 * Controllo del tetto di spesa prima di ogni chiamata (ARCHITETTURA §4.3, D53, D93, D99).
 */
import { statoTetto, type StatoTetto } from "@/domain/tetto";
import { TETTO } from "./config";
import { ErroreIA } from "./tipi";

/** Stato del tetto per una spesa in dollari; il tetto in euro viene dalle impostazioni (predefinito 3 €). */
export function statoDaSpesa(spesaUsd: number, tettoEur: number = TETTO.tettoEur): StatoTetto {
  return statoTetto(spesaUsd, { ...TETTO, tettoEur });
}

/** Lancia ErroreIA("tetto_raggiunto") se la spesa del mese ha raggiunto il tetto. */
export function controllaTetto(spesaUsd: number, tettoEur: number = TETTO.tettoEur): void {
  if (statoDaSpesa(spesaUsd, tettoEur).livello === "bloccato") {
    throw new ErroreIA("Tetto di spesa IA del mese raggiunto", "tetto_raggiunto");
  }
}
