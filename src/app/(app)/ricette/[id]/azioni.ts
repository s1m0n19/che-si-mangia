"use server";
/**
 * Variante di una ricetta dell'archivio [RF-34, CA-11]: la richiesta a parole va all'IA con il contesto
 * di cucina [D35]; il risultato non si salva qui, ma apre la revisione ("Aggiorna questa" o "Salva come nuova").
 */
import { z } from "zod";
import { creaVariante, ErroreIA, statoTettoDelMese } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import type { TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { contestoIA } from "@/data/idee";
import { elencoPerRevisione } from "@/data/ingredienti";
import { leggiRicetta } from "@/data/ricette";
import { proposteIngredientiNuovi, type PropostaIngrediente } from "@/domain/proposte";
import type { Ricetta } from "@/domain/ricetta";
import { nomiRiconosciuti } from "@/domain/suggerimenti";

export type EsitoVariante =
  | { ok: true; ricetta: Ricetta; proposte: PropostaIngrediente[]; modifiche: string }
  | { ok: false; messaggio: string; tetto?: TettoVisibile };

const Richiesta = z.strictObject({
  id: z.number().int().positive(),
  richiesta: z.string().trim().min(3, "Scrivi cosa vuoi cambiare.").max(500, "La richiesta è troppo lunga."),
});

export async function creaVarianteAzione(dati: unknown): Promise<EsitoVariante> {
  await richiediSessione();
  const d = Richiesta.safeParse(dati);
  if (!d.success) return { ok: false, messaggio: d.error.issues[0]?.message ?? "Richiesta non valida." };
  const [archiviata, contesto, elenco] = await Promise.all([leggiRicetta(d.data.id), contestoIA(), elencoPerRevisione()]);
  if (!archiviata) return { ok: false, messaggio: "Questa ricetta non c'è più." };

  try {
    const r = await creaVariante(contesto, archiviata.ricetta, d.data.richiesta, elenco.voci.map((v) => v.nome));
    const { ricetta, classificazione, modifiche } = r.dati;
    return { ok: true, ricetta, modifiche, proposte: proposteIngredientiNuovi(ricetta, classificazione, nomiRiconosciuti(elenco.voci), elenco.famiglie, elenco.voci) };
  } catch (e) {
    const tetto = await statoTettoDelMese();
    if (e instanceof ErroreIA && e.motivo === "tetto_raggiunto")
      return { ok: false, tetto, messaggio: `Hai raggiunto il tetto di spesa IA di questo mese: le varianti tornano disponibili ${tetto.riapre}.` };
    if (e instanceof ErroreIA && e.motivo === "risposta_non_valida")
      return { ok: false, tetto, messaggio: "L'IA non è riuscita a preparare una variante completa. Riprova, magari spiegando meglio cosa cambiare." };
    console.error("Variante non riuscita", e);
    return { ok: false, tetto, messaggio: "Il servizio IA non risponde in questo momento. Riprova tra poco." };
  }
}
