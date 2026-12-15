"use server";
/**
 * Variante di una ricetta dell'archivio [RF-34, CA-11]: la richiesta a parole va all'IA con il contesto
 * di cucina [D35]; il risultato non si salva qui, ma apre la revisione ("Aggiorna questa" o "Salva come nuova").
 */
import { z } from "zod";
import { creaVariante, ErroreIA, proponiSostituzioni, statoTettoDelMese, type Restrizione as RestrizioneIA } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import type { TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { contestoIA } from "@/data/idee";
import { elencoPerRevisione } from "@/data/ingredienti";
import { leggiRicetta } from "@/data/ricette";
import { formattaQuantita } from "@/domain/formato";
import { passaggiPerPersone } from "@/domain/passaggi";
import { righePerPersone } from "@/domain/porzioni";
import { proposteIngredientiNuovi, type PropostaIngrediente } from "@/domain/proposte";
import { NOMI_RESTRIZIONI, RESTRIZIONI } from "@/domain/ricerca";
import type { Ricetta } from "@/domain/ricetta";
import { nomiRiconosciuti } from "@/domain/suggerimenti";
import { normalizzaNome } from "@/domain/testo";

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

export type EsitoSostituzioni =
  | { ok: true; alternative: { ingrediente: string; dose: string; nota: string; inBase: boolean }[] }
  | { ok: false; messaggio: string; tetto?: TettoVisibile };

const RichiestaSostituzioni = z.strictObject({
  id: z.number().int().positive(),
  indice: z.number().int().min(0).max(200),
  persone: z.number().int().min(1).max(99),
  restrizioni: z.array(z.enum(RESTRIZIONI)).max(4),
});

/**
 * "Non ce l'ho" (fase 8): 2–3 alternative a un ingrediente, per le persone scelte, con il contesto di
 * cucina [D35] e le restrizioni in corso. Un consiglio al momento: la ricetta non cambia.
 */
export async function proponiSostituzioniAzione(dati: unknown): Promise<EsitoSostituzioni> {
  await richiediSessione();
  const d = RichiestaSostituzioni.safeParse(dati);
  if (!d.success) return { ok: false, messaggio: "Richiesta non valida." };
  const { id, indice, persone, restrizioni } = d.data;
  const [archiviata, contesto] = await Promise.all([leggiRicetta(id), contestoIA()]);
  const r = archiviata?.ricetta;
  if (!r || !r.ingredienti[indice]) return { ok: false, messaggio: "Questa ricetta non c'è più o è cambiata: ricarica la pagina." };

  // La ricetta con le dosi per le persone scelte, anche nei passaggi [D100].
  const ingredienti = righePerPersone(r.ingredienti, r.porzioni, persone).map((x) => ({ ...x, arrotondato: undefined }));
  const passaggi = passaggiPerPersone(r.passaggi, r.ingredienti, r.porzioni, persone).passaggi.map((p) => p.map((x) => x.testo).join(""));
  const riga = ingredienti[indice];
  const quantita = formattaQuantita(riga);
  const mancante = quantita ? `${riga.ingrediente} (${quantita})` : riga.ingrediente;

  try {
    const risposta = await proponiSostituzioni(
      contesto,
      { ...r, porzioni: persone, ingredienti, passaggi },
      mancante,
      restrizioni.map((x) => NOMI_RESTRIZIONI[x] as RestrizioneIA),
    );
    const base = new Set(contesto.baseFissa.map(normalizzaNome));
    return { ok: true, alternative: risposta.dati.alternative.map((a) => ({ ...a, inBase: base.has(normalizzaNome(a.ingrediente)) })) };
  } catch (e) {
    const tetto = await statoTettoDelMese();
    if (e instanceof ErroreIA && e.motivo === "tetto_raggiunto")
      return { ok: false, tetto, messaggio: `Hai raggiunto il tetto di spesa IA di questo mese: le sostituzioni tornano disponibili ${tetto.riapre}.` };
    if (e instanceof ErroreIA && e.motivo === "risposta_non_valida") return { ok: false, tetto, messaggio: "L'IA non ha trovato alternative valide questa volta. Riprova." };
    console.error("Sostituzioni non riuscite", e);
    return { ok: false, tetto, messaggio: "Il servizio IA non risponde in questo momento. Riprova tra poco." };
  }
}
