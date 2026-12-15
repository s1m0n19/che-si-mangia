/**
 * Difficoltà e attrezzi per le ricette già in archivio (fase 9): ricette da classificare in forma
 * compatta per l'IA e salvataggio delle proposte confermate. Solo lato server.
 */
import "server-only";
import { asc, inArray, isNull, sql } from "drizzle-orm";
import type { RicettaDaClassificare } from "@/ai";
import { formattaQuantita } from "@/domain/formato";
import type { Attrezzo, Difficolta, Unita } from "@/domain/ricetta";
import { db } from "./db";
import { ingredientVariant, recipe, recipeIngredient, recipeStep } from "./schema";

/** Ricette senza difficoltà indicata, in ordine di titolo. */
export async function ricetteSenzaDifficolta(): Promise<{ id: number; titolo: string }[]> {
  return db.select({ id: recipe.id, titolo: recipe.titolo }).from(recipe).where(isNull(recipe.difficolta)).orderBy(asc(recipe.titolo));
}

export async function ricetteDaClassificare(ids: number[]): Promise<RicettaDaClassificare[]> {
  if (!ids.length) return [];
  const [ricette, righe, passaggi] = await db.batch([
    db.select({ id: recipe.id, titolo: recipe.titolo }).from(recipe).where(inArray(recipe.id, ids)),
    db
      .select({ recipeId: recipeIngredient.recipeId, nome: ingredientVariant.nome, quantita: recipeIngredient.quantita, unita: recipeIngredient.unita, quantitaTesto: recipeIngredient.quantitaTesto })
      .from(recipeIngredient)
      .innerJoin(ingredientVariant, sql`${ingredientVariant.id} = ${recipeIngredient.variantId}`)
      .where(inArray(recipeIngredient.recipeId, ids))
      .orderBy(asc(recipeIngredient.recipeId), asc(recipeIngredient.posizione)),
    db.select({ recipeId: recipeStep.recipeId, testo: recipeStep.testo }).from(recipeStep).where(inArray(recipeStep.recipeId, ids)).orderBy(asc(recipeStep.recipeId), asc(recipeStep.posizione)),
  ]);
  return ricette.map((r) => ({
    id: r.id,
    titolo: r.titolo,
    ingredienti: righe.filter((x) => x.recipeId === r.id).map((x) => `${formattaQuantita({ ...x, unita: x.unita as Unita | null })} ${x.nome}`.trim()),
    passaggi: passaggi.filter((x) => x.recipeId === r.id).map((x) => x.testo),
  }));
}

/** Salva le proposte confermate (non cambia la data di modifica: non è una modifica del contenuto). */
export async function salvaDifficoltaAttrezzi(voci: { id: number; difficolta: Difficolta | null; attrezzatura: Attrezzo[] }[]): Promise<void> {
  if (!voci.length) return;
  await db.batch(
    voci.map((v) => db.update(recipe).set({ difficolta: v.difficolta, attrezzatura: v.attrezzatura }).where(sql`${recipe.id} = ${v.id}`)) as unknown as Parameters<typeof db.batch>[0],
  );
}
