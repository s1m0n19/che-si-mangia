/**
 * Idee dell'IA e "Idee recenti" (ARCHITETTURA §3.3, D56). Solo lato server.
 * Le richieste più vecchie di 7 giorni si cancellano a ogni scrittura e lettura della cronologia.
 */
import "server-only";
import { completaRicetta } from "@/domain/ricetta";
import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { contaIdeeRecenti, GIORNI_IDEE, type ParametriIdee, type RicettaGenerata, type RichiestaIdee } from "@/domain/idee";
import type { Idea } from "@/domain/ricetta";
import { leggiBaseFissa } from "./base-fissa";
import { db } from "./db";
import { leggiImpostazioni } from "./impostazioni";
import { aiIdea, ingredientVariant } from "./schema";

const limite = sql`now() - make_interval(days => ${GIORNI_IDEE})`;

async function pulisciScadute(): Promise<void> {
  await db.delete(aiIdea).where(lt(aiIdea.creataIl, limite));
}

/** Nomi delle varianti, nello stesso ordine degli id (quelli non trovati si saltano). */
export async function nomiVarianti(ids: number[]): Promise<string[]> {
  if (!ids.length) return [];
  const righe = await db.select({ id: ingredientVariant.id, nome: ingredientVariant.nome }).from(ingredientVariant).where(inArray(ingredientVariant.id, ids));
  const nome = new Map(righe.map((r) => [r.id, r.nome]));
  return ids.flatMap((id) => nome.get(id) ?? []);
}

/** Contesto per l'IA [D35]: base fissa (senza ciò che stasera manca) e stile di cucina. Mai dati personali [RNF-16]. */
export async function contestoIA(staseraManca: number[] = []): Promise<ParametriIdee["contesto"]> {
  const [base, impostazioni] = await Promise.all([leggiBaseFissa(), leggiImpostazioni()]);
  return { baseFissa: await nomiVarianti(base.filter((id) => !staseraManca.includes(id))), stile: impostazioni.stileCucina };
}

export async function creaRichiestaIdee(parametri: ParametriIdee, idee: Idea[]): Promise<number> {
  await pulisciScadute();
  const [r] = await db.insert(aiIdea).values({ parametri, idee }).returning({ id: aiIdea.id });
  return r.id;
}

/** Una richiesta ancora in cronologia; null se non esiste o è scaduta. */
export async function leggiRichiestaIdee(id: number): Promise<RichiestaIdee | null> {
  const [r] = await db
    .select()
    .from(aiIdea)
    .where(and(eq(aiIdea.id, id), gte(aiIdea.creataIl, limite)));
  if (!r) return null;
  // Le ricette generate prima della fase 9 non hanno difficoltà e attrezzatura.
  const ricette = Object.fromEntries(Object.entries(r.ricette).map(([k, g]) => [k, { ...g, ricetta: completaRicetta(g.ricetta) }]));
  return { ...r, ricette };
}

/** Richieste degli ultimi 7 giorni, dalla più recente. */
export async function richiesteRecenti(): Promise<RichiestaIdee[]> {
  await pulisciScadute();
  return db.select().from(aiIdea).where(gte(aiIdea.creataIl, limite)).orderBy(desc(aiIdea.creataIl), desc(aiIdea.id));
}

export async function numeroIdeeRecenti(): Promise<number> {
  const righe = await db.select({ idee: aiIdea.idee, ricette: aiIdea.ricette, creataIl: aiIdea.creataIl }).from(aiIdea).where(gte(aiIdea.creataIl, limite));
  return contaIdeeRecenti(righe, new Date());
}

/** Conserva la ricetta generata da un'idea (per posizione), senza toccare le altre. */
export async function salvaRicettaGenerata(id: number, indice: number, generata: RicettaGenerata): Promise<void> {
  await db
    .update(aiIdea)
    .set({ ricette: sql`${aiIdea.ricette} || jsonb_build_object(${String(indice)}::text, ${JSON.stringify(generata)}::jsonb)` })
    .where(eq(aiIdea.id, id));
}

/** Dopo il salvataggio nel ricettario l'idea esce da "Idee recenti" [D56]. */
export async function segnaIdeaSalvata(id: number, indice: number, recipeId: number): Promise<void> {
  await db
    .update(aiIdea)
    .set({ ricette: sql`jsonb_set(${aiIdea.ricette}, array[${String(indice)}::text, 'salvataCome'], to_jsonb(${recipeId}::int))` })
    .where(and(eq(aiIdea.id, id), sql`${aiIdea.ricette} ? ${String(indice)}::text`));
}
