"use server";
/**
 * Ricetta completa da un'idea [RF-31, CA-10]: generata una sola volta e conservata nella richiesta,
 * così riaprendo l'idea (anche da "Idee recenti") non si paga di nuovo [D56].
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ErroreIA, generaRicetta, statoTettoDelMese, type Restrizione as RestrizioneIA } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import type { TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { leggiRichiestaIdee, salvaRicettaGenerata } from "@/data/idee";
import { elencoPerRevisione } from "@/data/ingredienti";
import { testoIdea } from "@/domain/idee";
import { NOMI_RESTRIZIONI } from "@/domain/ricerca";

export type EsitoGenerazione = { ok: true } | { ok: false; messaggio: string; tetto?: TettoVisibile };

const Posizione = z.strictObject({ id: z.number().int().positive(), indice: z.number().int().min(0).max(9) });

export async function generaRicettaAzione(dati: unknown): Promise<EsitoGenerazione> {
  await richiediSessione();
  const p = Posizione.safeParse(dati);
  if (!p.success) return { ok: false, messaggio: "Idea non valida." };
  const { id, indice } = p.data;

  const richiesta = await leggiRichiestaIdee(id);
  const idea = richiesta?.idee[indice];
  if (!richiesta || !idea) return { ok: false, messaggio: "Questa idea non c'è più: le idee restano 7 giorni." };
  if (richiesta.ricette[String(indice)]) return { ok: true };

  const { contesto, filtri } = richiesta.parametri;
  try {
    const elenco = await elencoPerRevisione();
    const r = await generaRicetta(
      contesto,
      { ...filtri, restrizioni: filtri.restrizioni.map((x) => NOMI_RESTRIZIONI[x] as RestrizioneIA) },
      testoIdea(idea),
      elenco.voci.map((v) => v.nome),
    );
    await salvaRicettaGenerata(id, indice, { ...r.dati, salvataCome: null });
    revalidatePath("/idee", "layout");
    return { ok: true };
  } catch (e) {
    const tetto = await statoTettoDelMese();
    if (e instanceof ErroreIA && e.motivo === "tetto_raggiunto")
      return { ok: false, tetto, messaggio: `Hai raggiunto il tetto di spesa IA di questo mese: torna disponibile ${tetto.riapre}.` };
    if (e instanceof ErroreIA && e.motivo === "risposta_non_valida")
      return { ok: false, tetto, messaggio: "L'IA non è riuscita a scrivere una ricetta completa questa volta. Riprova tra un momento." };
    console.error("Generazione della ricetta non riuscita", e);
    return { ok: false, tetto, messaggio: "Il servizio IA non risponde in questo momento. Riprova tra poco." };
  }
}
