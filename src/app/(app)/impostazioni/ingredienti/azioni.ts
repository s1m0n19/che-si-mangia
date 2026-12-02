"use server";
/**
 * Azioni server della gestione degli ingredienti: sessione e forma dei dati controllate
 * prima di ogni scrittura; le regole di contenuto le applica data/gestione-ingredienti.ts.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { richiediSessione } from "@/auth/sessione";
import {
  eliminaFamiglia,
  eliminaVariante,
  salvaFamiglia,
  salvaVariante,
  spostaVariante,
  unisciVarianti,
  type Esito,
} from "@/data/gestione-ingredienti";
import { CATEGORIE } from "@/domain/ingredienti";

const Id = z.number().int().positive();
const Bool3 = z.boolean().nullable();

const ModificaFamiglia = z.object({
  id: Id.nullable(),
  nome: z.string().max(80),
  categoria: z.enum(CATEGORIE),
  glutine: z.boolean(),
  lattosio: z.boolean(),
  carnePesce: z.boolean(),
  origineAnimale: z.boolean(),
});

const ModificaVariante = z.object({
  id: Id.nullable(),
  familyId: Id,
  nome: z.string().max(80),
  sinonimi: z.array(z.string().max(80)).max(50),
  glutine: Bool3,
  lattosio: Bool3,
  carnePesce: Bool3,
  origineAnimale: Bool3,
});

const nonValidi = { ok: false as const, problemi: ["dati non validi"] };

/** Le modifiche all'elenco toccano impostazioni, revisione e schede delle ricette. */
function aggiorna() {
  revalidatePath("/", "layout");
}

export async function salvaFamigliaAzione(dati: unknown): Promise<Esito<{ id: number }>> {
  await richiediSessione();
  const m = ModificaFamiglia.safeParse(dati);
  if (!m.success) return nonValidi;
  const esito = await salvaFamiglia(m.data);
  if (esito.ok) aggiorna();
  return esito;
}

export async function salvaVarianteAzione(dati: unknown): Promise<Esito<{ id: number }>> {
  await richiediSessione();
  const m = ModificaVariante.safeParse(dati);
  if (!m.success) return nonValidi;
  const esito = await salvaVariante(m.data);
  if (esito.ok) aggiorna();
  return esito;
}

export async function spostaVarianteAzione(variantId: unknown, famigliaId: unknown): Promise<Esito> {
  await richiediSessione();
  const v = Id.safeParse(variantId);
  const f = Id.safeParse(famigliaId);
  if (!v.success || !f.success) return nonValidi;
  const esito = await spostaVariante(v.data, f.data);
  if (esito.ok) aggiorna();
  return esito;
}

export async function unisciVariantiAzione(daId: unknown, inId: unknown): Promise<Esito<{ ricette: number }>> {
  await richiediSessione();
  const da = Id.safeParse(daId);
  const verso = Id.safeParse(inId);
  if (!da.success || !verso.success) return nonValidi;
  const esito = await unisciVarianti(da.data, verso.data);
  if (esito.ok) aggiorna();
  return esito;
}

export async function eliminaVarianteAzione(variantId: unknown): Promise<Esito> {
  await richiediSessione();
  const v = Id.safeParse(variantId);
  if (!v.success) return nonValidi;
  const esito = await eliminaVariante(v.data);
  if (esito.ok) aggiorna();
  return esito;
}

export async function eliminaFamigliaAzione(famigliaId: unknown): Promise<Esito> {
  await richiediSessione();
  const f = Id.safeParse(famigliaId);
  if (!f.success) return nonValidi;
  const esito = await eliminaFamiglia(f.data);
  if (esito.ok) aggiorna();
  return esito;
}
