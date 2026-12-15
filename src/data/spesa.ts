/**
 * Lista della spesa (fase 8): lettura, aggiunta con somma, spunte, pulizia. Solo lato server.
 */
import "server-only";
import { asc, eq, inArray, sql } from "drizzle-orm";
import type { Unita } from "@/domain/ricetta";
import { unisciVoci, type RigaPerSpesa, type VoceBase, type VoceLista, type VoceNuova } from "@/domain/spesa";
import { normalizzaNome } from "@/domain/testo";
import { db } from "./db";
import { ingredientFamily, ingredientVariant, pantryStaple, recipe, recipeIngredient, shoppingItem } from "./schema";

/** Variante generica: ha lo stesso nome della famiglia (come `eGenerica`) [D89]. */
const generica = (variante: string, famiglia: string) => normalizzaNome(variante) === normalizzaNome(famiglia);

export async function leggiLista(): Promise<VoceLista[]> {
  const righe = await db
    .select({
      id: shoppingItem.id,
      variantId: shoppingItem.variantId,
      quantita: shoppingItem.quantita,
      unita: shoppingItem.unita,
      quantitaTesto: shoppingItem.quantitaTesto,
      provenienze: shoppingItem.provenienze,
      spuntata: shoppingItem.spuntata,
      nome: ingredientVariant.nome,
      categoria: ingredientFamily.categoria,
    })
    .from(shoppingItem)
    .innerJoin(ingredientVariant, eq(ingredientVariant.id, shoppingItem.variantId))
    .innerJoin(ingredientFamily, eq(ingredientFamily.id, ingredientVariant.familyId))
    .orderBy(asc(shoppingItem.id));
  return righe.map((r) => ({ ...r, unita: r.unita as Unita | null }));
}

/** Voci ancora da comprare (per la home). */
export async function contaDaComprare(): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(shoppingItem).where(eq(shoppingItem.spuntata, false));
  return r?.n ?? 0;
}

/** Aggiunge le voci sommandole a quelle già in lista; quelle aggiornate tornano da comprare. */
export async function aggiungiAllaLista(nuove: VoceNuova[]): Promise<void> {
  if (!nuove.length) return;
  const esistenti = await db
    .select({
      id: shoppingItem.id,
      variantId: shoppingItem.variantId,
      quantita: shoppingItem.quantita,
      unita: shoppingItem.unita,
      quantitaTesto: shoppingItem.quantitaTesto,
      provenienze: shoppingItem.provenienze,
    })
    .from(shoppingItem)
    .where(inArray(shoppingItem.variantId, [...new Set(nuove.map((n) => n.variantId))]));
  const u = unisciVoci(
    esistenti.map((e) => ({ ...e, unita: e.unita as Unita | null })),
    nuove,
  );
  const istruzioni = [
    ...u.aggiorna.map((a) => db.update(shoppingItem).set({ quantita: a.quantita, provenienze: a.provenienze, spuntata: false }).where(eq(shoppingItem.id, a.id))),
    ...(u.inserisci.length ? [db.insert(shoppingItem).values(u.inserisci)] : []),
  ];
  if (istruzioni.length) await db.batch(istruzioni as unknown as Parameters<typeof db.batch>[0]);
}

export async function spuntaVoce(id: number, spuntata: boolean): Promise<void> {
  await db.update(shoppingItem).set({ spuntata }).where(eq(shoppingItem.id, id));
}

export async function togliSpuntate(): Promise<void> {
  await db.delete(shoppingItem).where(eq(shoppingItem.spuntata, true));
}

export async function svuotaLista(): Promise<void> {
  await db.delete(shoppingItem);
}

/** Righe di una ricetta per la spesa (con famiglia e variante generica) e il suo titolo. */
export async function righeRicettaPerSpesa(id: number): Promise<{ titolo: string; porzioni: number; righe: RigaPerSpesa[] } | null> {
  const [r] = await db.select({ titolo: recipe.titolo, porzioni: recipe.porzioniRiferimento }).from(recipe).where(eq(recipe.id, id));
  if (!r) return null;
  const righe = await db
    .select({
      variantId: recipeIngredient.variantId,
      familyId: ingredientVariant.familyId,
      nome: ingredientVariant.nome,
      famiglia: ingredientFamily.nome,
      quantita: recipeIngredient.quantita,
      unita: recipeIngredient.unita,
      quantitaTesto: recipeIngredient.quantitaTesto,
      facoltativo: recipeIngredient.facoltativo,
    })
    .from(recipeIngredient)
    .innerJoin(ingredientVariant, eq(ingredientVariant.id, recipeIngredient.variantId))
    .innerJoin(ingredientFamily, eq(ingredientFamily.id, ingredientVariant.familyId))
    .where(eq(recipeIngredient.recipeId, id))
    .orderBy(asc(recipeIngredient.posizione));
  return {
    ...r,
    righe: righe.map(({ famiglia, ...x }) => ({
      ...x,
      unita: x.unita as Unita | null,
      generica: generica(x.nome, famiglia),
    })),
  };
}

/** Base fissa con famiglia e variante generica, per sapere cosa c'è già in casa [D92]. */
export async function baseFissaPerSpesa(): Promise<VoceBase[]> {
  const righe = await db
    .select({ variantId: pantryStaple.variantId, familyId: ingredientVariant.familyId, nome: ingredientVariant.nome, famiglia: ingredientFamily.nome })
    .from(pantryStaple)
    .innerJoin(ingredientVariant, eq(ingredientVariant.id, pantryStaple.variantId))
    .innerJoin(ingredientFamily, eq(ingredientFamily.id, ingredientVariant.familyId));
  return righe.map((r) => ({ variantId: r.variantId, familyId: r.familyId, generica: generica(r.nome, r.famiglia) }));
}
