/**
 * Ricetta da foto o screenshot (fase 9): le immagini, già convalidate, vanno all'IA insieme ai nomi
 * dell'elenco; il risultato è quello di "Incolla testo" (revisione precompilata e ingredienti nuovi, D95).
 * Le immagini restano solo in memoria per la durata della richiesta. Solo lato server.
 */
import "server-only";
import { strutturaDaFoto, type Immagine } from "@/ai";
import { elencoPerRevisione } from "@/data/ingredienti";
import { proposteIngredientiNuovi } from "@/domain/proposte";
import { nomiRiconosciuti } from "@/domain/suggerimenti";
import { messaggioErrore, type EsitoStrutturazione } from "./strutturazione";

export async function strutturaFoto(immagini: Immagine[], nota: string): Promise<EsitoStrutturazione> {
  const elenco = await elencoPerRevisione();
  try {
    const r = await strutturaDaFoto(immagini, nota, elenco.voci.map((v) => v.nome));
    const { ricetta, classificazione } = r.dati;
    return { ok: true, ricetta, proposte: proposteIngredientiNuovi(ricetta, classificazione, nomiRiconosciuti(elenco.voci), elenco.famiglie, elenco.voci) };
  } catch (e) {
    const m = await messaggioErrore(e);
    return {
      ok: false,
      ...m,
      messaggio: m.motivo === "risposta_non_valida" ? "Dalle immagini non si legge una ricetta completa. Prova con foto più nitide o aggiungi la pagina che manca, oppure compila a mano." : m.messaggio,
    };
  }
}
