/**
 * Strutturazione con l'IA per l'inserimento da testo e da link (fase 5). Solo lato server:
 * le azioni che la usano controllano prima la sessione.
 */
import "server-only";
import { ErroreIA, statoTettoDelMese, strutturaRicetta } from "@/ai";
import { elencoPerRevisione } from "@/data/ingredienti";
import { proposteIngredientiNuovi, type PropostaIngrediente } from "@/domain/proposte";
import type { Ricetta } from "@/domain/ricetta";
import { nomiRiconosciuti } from "@/domain/suggerimenti";

export type MotivoErrore = "tetto_raggiunto" | "non_disponibile" | "risposta_non_valida" | "dati";

export type EsitoStrutturazione =
  | { ok: true; ricetta: Ricetta; proposte: PropostaIngrediente[] }
  | { ok: false; motivo: MotivoErrore; messaggio: string };

export async function messaggioErrore(e: unknown): Promise<{ motivo: MotivoErrore; messaggio: string }> {
  if (e instanceof ErroreIA && e.motivo === "tetto_raggiunto") {
    const t = await statoTettoDelMese();
    return { motivo: "tetto_raggiunto", messaggio: `Hai raggiunto il tetto di spesa IA di questo mese: torna disponibile ${t.riapre}. Intanto puoi compilare a mano.` };
  }
  if (e instanceof ErroreIA && e.motivo === "risposta_non_valida")
    return { motivo: "risposta_non_valida", messaggio: "L'IA non è riuscita a ricavare una ricetta completa. Prova a ripulire il testo, oppure compila a mano." };
  console.error("Strutturazione non riuscita", e);
  return { motivo: "non_disponibile", messaggio: "Il servizio IA non risponde in questo momento. Riprova tra poco, oppure compila a mano." };
}

/**
 * Struttura un testo con l'IA [RF-11]: i nomi dell'elenco vanno come contesto, così l'IA li riusa;
 * per gli ingredienti che restano fuori prepara le proposte del riepilogo [D95].
 */
export async function strutturaConElenco(testo: string): Promise<EsitoStrutturazione> {
  const elenco = await elencoPerRevisione();
  try {
    const r = await strutturaRicetta(testo, elenco.voci.map((v) => v.nome));
    const { ricetta, classificazione } = r.dati;
    return { ok: true, ricetta, proposte: proposteIngredientiNuovi(ricetta, classificazione, nomiRiconosciuti(elenco.voci), elenco.famiglie, elenco.voci) };
  } catch (e) {
    return { ok: false, ...(await messaggioErrore(e)) };
  }
}
