"use server";
/** Lista della spesa (fase 8): aggiunte dalla ricetta e dalla ricerca, spunte, pulizia. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { richiediSessione } from "@/auth/sessione";
import { aggiungiAllaLista, righeRicettaPerSpesa, spuntaVoce, svuotaLista, togliSpuntate } from "@/data/spesa";
import { vociDaRighe } from "@/domain/spesa";

export type EsitoSpesa = { ok: true } | { ok: false; messaggio: string };

const id = z.number().int().positive();
const persone = z.number().int().min(1).max(99);

function aggiorna() {
  revalidatePath("/spesa");
  revalidatePath("/");
}

/** Righe scelte nel foglio della pagina ricetta, per le persone della pagina. */
export async function aggiungiDaRicettaAzione(dati: unknown): Promise<EsitoSpesa> {
  await richiediSessione();
  const p = z.strictObject({ id, persone, indici: z.array(z.number().int().min(0)).min(1).max(200) }).safeParse(dati);
  if (!p.success) return { ok: false, messaggio: "Richiesta non valida." };
  const r = await righeRicettaPerSpesa(p.data.id);
  if (!r) return { ok: false, messaggio: "Questa ricetta non c'è più." };
  await aggiungiAllaLista(vociDaRighe(r.righe, r.porzioni, p.data.persone, p.data.indici, r.titolo));
  aggiorna();
  return { ok: true };
}

/** Mancanti di una ricetta trovata in "Cosa cucino?", per le persone della ricerca (o della ricetta). */
export async function aggiungiMancantiAzione(dati: unknown): Promise<EsitoSpesa> {
  await richiediSessione();
  const p = z.strictObject({ id, persone: persone.nullable(), varianti: z.array(id).min(1).max(20) }).safeParse(dati);
  if (!p.success) return { ok: false, messaggio: "Richiesta non valida." };
  const r = await righeRicettaPerSpesa(p.data.id);
  if (!r) return { ok: false, messaggio: "Questa ricetta non c'è più." };
  const varianti = new Set(p.data.varianti);
  const indici = r.righe.flatMap((x, i) => (varianti.has(x.variantId) && !x.facoltativo ? [i] : []));
  await aggiungiAllaLista(vociDaRighe(r.righe, r.porzioni, p.data.persone ?? r.porzioni, indici, r.titolo));
  aggiorna();
  return { ok: true };
}

export async function spuntaVoceAzione(dati: unknown): Promise<EsitoSpesa> {
  await richiediSessione();
  const p = z.strictObject({ id, spuntata: z.boolean() }).safeParse(dati);
  if (!p.success) return { ok: false, messaggio: "Richiesta non valida." };
  await spuntaVoce(p.data.id, p.data.spuntata);
  aggiorna();
  return { ok: true };
}

export async function togliSpuntateAzione(): Promise<EsitoSpesa> {
  await richiediSessione();
  await togliSpuntate();
  aggiorna();
  return { ok: true };
}

export async function svuotaListaAzione(): Promise<EsitoSpesa> {
  await richiediSessione();
  await svuotaLista();
  aggiorna();
  return { ok: true };
}
