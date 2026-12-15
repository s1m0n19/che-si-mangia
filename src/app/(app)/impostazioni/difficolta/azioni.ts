"use server";
/** Difficoltà e attrezzi per le ricette già in archivio (fase 9): proposte dell'IA a gruppi, poi salvataggio confermato. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { classificaRicette, ErroreIA, statoTettoDelMese } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import type { TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { ricetteDaClassificare, salvaDifficoltaAttrezzi } from "@/data/classificazione";
import { ordinaAttrezzi } from "@/domain/archivio";
import { Attrezzo, Difficolta, RICETTE_PER_GRUPPO } from "@/domain/ricetta";

export type Proposta = { id: number; difficolta: Difficolta | null; attrezzatura: Attrezzo[] };
export type EsitoProposte = { ok: true; proposte: Proposta[] } | { ok: false; messaggio: string; tetto?: TettoVisibile };

export async function proponiDifficoltaAzione(dati: unknown): Promise<EsitoProposte> {
  await richiediSessione();
  const p = z.strictObject({ ids: z.array(z.number().int().positive()).min(1).max(RICETTE_PER_GRUPPO) }).safeParse(dati);
  if (!p.success) return { ok: false, messaggio: "Richiesta non valida." };
  const ricette = await ricetteDaClassificare(p.data.ids);
  if (!ricette.length) return { ok: true, proposte: [] };
  try {
    const r = await classificaRicette(ricette);
    return { ok: true, proposte: r.dati.ricette.map((x) => ({ id: x.id, difficolta: x.difficolta, attrezzatura: ordinaAttrezzi(x.attrezzatura) })) };
  } catch (e) {
    const tetto = await statoTettoDelMese();
    if (e instanceof ErroreIA && e.motivo === "tetto_raggiunto") return { ok: false, tetto, messaggio: `Hai raggiunto il tetto di spesa IA di questo mese: riprova ${tetto.riapre}.` };
    console.error("Classificazione delle ricette non riuscita", e);
    return { ok: false, tetto, messaggio: "Il servizio IA non ha risposto bene questa volta. Riprova tra poco." };
  }
}

const Voce = z.strictObject({ id: z.number().int().positive(), difficolta: Difficolta.nullable(), attrezzatura: z.array(Attrezzo).max(11) });

export async function salvaDifficoltaAzione(dati: unknown): Promise<{ ok: boolean }> {
  await richiediSessione();
  const p = z.strictObject({ voci: z.array(Voce).min(1).max(1000) }).safeParse(dati);
  if (!p.success) return { ok: false };
  await salvaDifficoltaAttrezzi(p.data.voci.map((v) => ({ ...v, attrezzatura: ordinaAttrezzi(v.attrezzatura) })));
  revalidatePath("/", "layout");
  return { ok: true };
}
