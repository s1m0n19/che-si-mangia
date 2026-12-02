/**
 * Scritture della gestione degli ingredienti (fase 2). Solo lato server.
 * Ogni operazione rilegge l'elenco, lo controlla con le regole di domain/gestione-ingredienti.ts
 * e scrive tutto in un unico `db.batch` (il driver HTTP di Neon non ha transazioni interattive).
 */
import "server-only";
import { asc, eq, inArray, sql } from "drizzle-orm";
import {
  eGenerica,
  nomePulito,
  problemiEliminazioneFamiglia,
  problemiEliminazioneVariante,
  problemiFamiglia,
  problemiVariante,
  proprietaCanoniche,
  sinonimiPuliti,
  spostamento,
  unione,
  type DatiElenco,
  type ModificaFamiglia,
  type ModificaVariante,
} from "@/domain/gestione-ingredienti";
import { db } from "./db";
import { ingredientFamily, ingredientSynonym, ingredientVariant, pantryStaple, recipe, recipeIngredient } from "./schema";

export type Esito<T = object> = ({ ok: true } & T) | { ok: false; problemi: string[] };

/** Fotografia dell'elenco con il numero di ricette che usano ogni variante. */
export async function datiElenco(): Promise<DatiElenco> {
  const [famiglie, varianti, sinonimi, usi] = await Promise.all([
    db.select().from(ingredientFamily),
    db.select().from(ingredientVariant),
    db.select().from(ingredientSynonym),
    db
      .select({ id: recipeIngredient.variantId, n: sql<number>`count(distinct ${recipeIngredient.recipeId})::int` })
      .from(recipeIngredient)
      .groupBy(recipeIngredient.variantId),
  ]);
  const usiDi = new Map(usi.map((u) => [u.id, u.n]));
  return {
    famiglie: famiglie.map((f) => ({
      id: f.id,
      nome: f.nome,
      categoria: f.categoria,
      glutine: f.glutine,
      lattosio: f.lattosio,
      carnePesce: f.carnePesce,
      origineAnimale: f.origineAnimale,
    })),
    varianti: varianti.map((v) => ({
      id: v.id,
      familyId: v.familyId,
      nome: v.nome,
      glutine: v.glutine,
      lattosio: v.lattosio,
      carnePesce: v.carnePesce,
      origineAnimale: v.origineAnimale,
      usi: usiDi.get(v.id) ?? 0,
    })),
    sinonimi: sinonimi.map((s) => ({ id: s.id, testo: s.testo, variantId: s.variantId, familyId: s.familyId })),
  };
}

/** Ricette (distinte) che usano almeno una variante di ciascuna famiglia. */
export async function usiPerFamiglia(): Promise<Record<number, number>> {
  const righe = await db
    .select({ id: ingredientVariant.familyId, n: sql<number>`count(distinct ${recipeIngredient.recipeId})::int` })
    .from(recipeIngredient)
    .innerJoin(ingredientVariant, eq(ingredientVariant.id, recipeIngredient.variantId))
    .groupBy(ingredientVariant.familyId);
  return Object.fromEntries(righe.map((r) => [r.id, r.n]));
}

/** Ricette che usano una variante, per la scheda. */
export async function ricetteConVariante(variantId: number): Promise<{ id: number; titolo: string }[]> {
  return db
    .selectDistinct({ id: recipe.id, titolo: recipe.titolo })
    .from(recipeIngredient)
    .innerJoin(recipe, eq(recipe.id, recipeIngredient.recipeId))
    .where(eq(recipeIngredient.variantId, variantId))
    .orderBy(asc(recipe.titolo));
}

const prossimoId = async (tabella: "ingredient_family" | "ingredient_variant") =>
  (await db.execute<{ id: number }>(sql`select nextval(pg_get_serial_sequence(${tabella}, 'id'))::int as id`)).rows[0].id;

const ricalcolaUsi = (ids: number[]) =>
  db
    .update(ingredientVariant)
    .set({
      contatoreUso: sql`(select count(distinct ri.recipe_id)::int from recipe_ingredient ri where ri.variant_id = ${sql.raw(`"ingredient_variant"."id"`)})`,
    })
    .where(inArray(ingredientVariant.id, ids));

/** Famiglia nuova (con la sua variante generica) o modificata (la generica la segue nel nome) [D89]. */
export async function salvaFamiglia(m: ModificaFamiglia): Promise<Esito<{ id: number }>> {
  const d = await datiElenco();
  const nome = nomePulito(m.nome);
  const problemi = problemiFamiglia({ ...m, nome }, d);
  if (problemi.length) return { ok: false, problemi };
  const valori = { nome, categoria: m.categoria, glutine: m.glutine, lattosio: m.lattosio, carnePesce: m.carnePesce, origineAnimale: m.origineAnimale };

  if (m.id === null) {
    const id = await prossimoId("ingredient_family");
    await db.batch([db.insert(ingredientFamily).values({ id, ...valori }), db.insert(ingredientVariant).values({ familyId: id, nome })]);
    return { ok: true, id };
  }
  const famigliaId = m.id;
  const attuale = d.famiglie.find((f) => f.id === famigliaId);
  if (!attuale) return { ok: false, problemi: ["la famiglia non esiste più"] };
  const generica = d.varianti.find((v) => v.familyId === famigliaId && eGenerica(v, d.famiglie));
  await db.batch([
    db.update(ingredientFamily).set(valori).where(eq(ingredientFamily.id, famigliaId)),
    ...(generica ? [db.update(ingredientVariant).set({ nome }).where(eq(ingredientVariant.id, generica.id))] : []),
  ] as unknown as Parameters<typeof db.batch>[0]);
  return { ok: true, id: famigliaId };
}

/** Variante nuova o modificata, con i suoi sinonimi (sostituiti in blocco). */
export async function salvaVariante(m: ModificaVariante): Promise<Esito<{ id: number }>> {
  const d = await datiElenco();
  const nome = nomePulito(m.nome);
  const sinonimi = sinonimiPuliti(nome, m.sinonimi);
  const problemi = problemiVariante({ ...m, nome, sinonimi }, d);
  if (problemi.length) return { ok: false, problemi };
  const f = d.famiglie.find((x) => x.id === m.familyId)!;
  const proprieta = proprietaCanoniche(f, m);

  if (m.id !== null) {
    const attuale = d.varianti.find((v) => v.id === m.id);
    if (!attuale) return { ok: false, problemi: ["l'ingrediente non esiste più"] };
    if (attuale.familyId !== m.familyId) return { ok: false, problemi: ["per cambiare famiglia usa «Sposta in un'altra famiglia»"] };
  }
  const id = m.id ?? (await prossimoId("ingredient_variant"));
  await db.batch([
    m.id === null
      ? db.insert(ingredientVariant).values({ id, familyId: m.familyId, nome, ...proprieta })
      : db.update(ingredientVariant).set({ nome, ...proprieta }).where(eq(ingredientVariant.id, id)),
    db.delete(ingredientSynonym).where(eq(ingredientSynonym.variantId, id)),
    ...(sinonimi.length ? [db.insert(ingredientSynonym).values(sinonimi.map((testo) => ({ variantId: id, testo })))] : []),
  ] as unknown as Parameters<typeof db.batch>[0]);
  return { ok: true, id };
}

export async function spostaVariante(variantId: number, famigliaId: number): Promise<Esito> {
  const esito = spostamento(variantId, famigliaId, await datiElenco());
  if (!esito.ok) return esito;
  await db.update(ingredientVariant).set({ familyId: famigliaId, ...esito.proprieta }).where(eq(ingredientVariant.id, variantId));
  return { ok: true };
}

/** Unisce il doppione `daId` in `inId`: ricette, nome e sinonimi passano all'altro; il doppione sparisce. */
export async function unisciVarianti(daId: number, inId: number): Promise<Esito<{ ricette: number }>> {
  const esito = unione(daId, inId, await datiElenco());
  if (!esito.ok) return esito;
  const { nuoviSinonimi, ricette } = esito.effetti;
  // Se il doppione era nella base fissa, al suo posto entra l'ingrediente che resta [D92].
  const inBase = (await db.select({ id: pantryStaple.id }).from(pantryStaple).where(eq(pantryStaple.variantId, daId))).length > 0;
  await db.batch([
    ...(inBase ? [db.insert(pantryStaple).values({ variantId: inId }).onConflictDoNothing()] : []),
    db.update(recipeIngredient).set({ variantId: inId }).where(eq(recipeIngredient.variantId, daId)),
    db.delete(ingredientSynonym).where(eq(ingredientSynonym.variantId, daId)),
    db.delete(ingredientVariant).where(eq(ingredientVariant.id, daId)),
    ...(nuoviSinonimi.length ? [db.insert(ingredientSynonym).values(nuoviSinonimi.map((t) => ({ variantId: inId, testo: nomePulito(t) })))] : []),
    ricalcolaUsi([inId]),
  ] as unknown as Parameters<typeof db.batch>[0]);
  return { ok: true, ricette };
}

export async function eliminaVariante(variantId: number): Promise<Esito> {
  const problemi = problemiEliminazioneVariante(variantId, await datiElenco());
  if (problemi.length) return { ok: false, problemi };
  await db.delete(ingredientVariant).where(eq(ingredientVariant.id, variantId)); // i sinonimi se ne vanno in cascata
  return { ok: true };
}

/** Elimina una famiglia senza varianti usate, con tutte le sue varianti. */
export async function eliminaFamiglia(famigliaId: number): Promise<Esito> {
  const problemi = problemiEliminazioneFamiglia(famigliaId, await datiElenco());
  if (problemi.length) return { ok: false, problemi };
  await db.batch([
    db.delete(ingredientVariant).where(eq(ingredientVariant.familyId, famigliaId)),
    db.delete(ingredientFamily).where(eq(ingredientFamily.id, famigliaId)),
  ]);
  return { ok: true };
}
