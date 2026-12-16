/**
 * Stato di cottura del giorno e liste della home (fase 4). Solo lato server.
 */
import "server-only";
import { and, count, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { avanzamento, giornoDi, spunteValide, type Avanzamento } from "@/domain/cucina";
import { tempoTotale } from "@/domain/filtri";
import type { Portata } from "@/domain/ricetta";
import { db } from "./db";
import { cookingState, recipe, recipeIngredient, recipeStep } from "./schema";

export interface StatoCottura {
  persone: number;
  ingredientiSpuntati: number[];
  passaggiSpuntati: number[];
}

const oggi = () => giornoDi(new Date());

/** Stato di oggi per una ricetta, o null se oggi non è in cottura. */
export async function leggiStatoCottura(recipeId: number): Promise<StatoCottura | null> {
  const [r] = await db
    .select({ persone: cookingState.persone, ingredientiSpuntati: cookingState.ingredientiSpuntati, passaggiSpuntati: cookingState.passaggiSpuntati })
    .from(cookingState)
    .where(and(eq(cookingState.recipeId, recipeId), eq(cookingState.giorno, oggi())));
  return r ?? null;
}

/** Quanti ingredienti e passaggi ha una ricetta (per controllare le spunte ricevute). */
async function dimensioni(recipeId: number) {
  const [[i], [p]] = await Promise.all([
    db.select({ n: count() }).from(recipeIngredient).where(eq(recipeIngredient.recipeId, recipeId)),
    db.select({ n: count() }).from(recipeStep).where(eq(recipeStep.recipeId, recipeId)),
  ]);
  return { ingredienti: i.n, passaggi: p.n };
}

/**
 * Salva (o crea, aprendo la modalità cucina) lo stato di oggi: da qui la ricetta è "In corso oggi" [RF-45].
 * Pulisce intanto gli stati dei giorni passati.
 */
export async function salvaStatoCottura(recipeId: number, s: StatoCottura): Promise<boolean> {
  const [esiste] = await db.select({ id: recipe.id }).from(recipe).where(eq(recipe.id, recipeId));
  if (!esiste) return false;
  const n = await dimensioni(recipeId);
  const giorno = oggi();
  const valori = {
    persone: Math.min(99, Math.max(1, Math.round(s.persone))),
    ingredientiSpuntati: spunteValide(s.ingredientiSpuntati, n.ingredienti),
    passaggiSpuntati: spunteValide(s.passaggiSpuntati, n.passaggi),
    aggiornatoIl: sql`now()`,
  };
  await db.batch([
    db.delete(cookingState).where(lt(cookingState.giorno, giorno)),
    db
      .insert(cookingState)
      .values({ recipeId, giorno, ...valori })
      .onConflictDoUpdate({ target: [cookingState.recipeId, cookingState.giorno], set: valori }),
  ]);
  return true;
}

export interface InCorso {
  id: number;
  titolo: string;
  persone: number;
  avanzamento: Avanzamento;
}

/** Ricette in cottura oggi, l'ultima toccata per prima [RF-50]. */
export async function inCorsoOggi(): Promise<InCorso[]> {
  const righe = await db
    .select({ id: recipe.id, titolo: recipe.titolo, persone: cookingState.persone, spuntati: cookingState.passaggiSpuntati })
    .from(cookingState)
    .innerJoin(recipe, eq(recipe.id, cookingState.recipeId))
    .where(eq(cookingState.giorno, oggi()))
    .orderBy(desc(cookingState.aggiornatoIl));
  if (!righe.length) return [];
  const passi = await db
    .select({ recipeId: recipeStep.recipeId, n: count() })
    .from(recipeStep)
    .where(inArray(recipeStep.recipeId, righe.map((r) => r.id)))
    .groupBy(recipeStep.recipeId);
  const totale = new Map(passi.map((p) => [p.recipeId, p.n]));
  return righe.map((r) => ({ id: r.id, titolo: r.titolo, persone: r.persone, avanzamento: avanzamento(totale.get(r.id) ?? 0, r.spuntati) }));
}

export interface Recente {
  id: number;
  titolo: string;
  portata: Portata;
  tempoTotaleMin: number | null;
  preferito: boolean;
}

/** Le ultime ricette aperte o aggiunte [RF-50, fase 4]. */
export async function aperteDiRecente(quante = 5): Promise<Recente[]> {
  const righe = await db
    .select({
      id: recipe.id,
      titolo: recipe.titolo,
      portata: recipe.portata,
      preparazione: recipe.tempoPreparazioneMin,
      cottura: recipe.tempoCotturaMin,
      preferito: recipe.preferito,
    })
    .from(recipe)
    .orderBy(desc(sql`greatest(${recipe.apertaIl}, ${recipe.creataIl})`), desc(recipe.id))
    .limit(quante);
  return righe.map((r) => ({
    id: r.id,
    titolo: r.titolo,
    portata: r.portata as Portata,
    tempoTotaleMin: tempoTotale(r.preparazione, r.cottura),
    preferito: r.preferito,
  }));
}

/** Stato di cottura di oggi di tutte le ricette, per la copia offline (fase 10). */
export async function statiDiOggi(): Promise<{ recipeId: number; persone: number; ingredientiSpuntati: number[]; passaggiSpuntati: number[] }[]> {
  return db
    .select({ recipeId: cookingState.recipeId, persone: cookingState.persone, ingredientiSpuntati: cookingState.ingredientiSpuntati, passaggiSpuntati: cookingState.passaggiSpuntati })
    .from(cookingState)
    .where(eq(cookingState.giorno, oggi()));
}
