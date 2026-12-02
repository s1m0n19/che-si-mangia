/**
 * Base fissa [D37, D92]. Solo lato server.
 */
import "server-only";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { ingredientVariant, pantryStaple } from "./schema";

/** Varianti della base fissa, nell'ordine in cui sono state aggiunte. */
export async function leggiBaseFissa(): Promise<number[]> {
  const righe = await db.select({ id: pantryStaple.variantId }).from(pantryStaple).orderBy(pantryStaple.creatoIl, pantryStaple.id);
  return righe.map((r) => r.id);
}

export async function aggiungiABaseFissa(variantId: number): Promise<{ ok: true } | { ok: false; problemi: string[] }> {
  const [v] = await db.select({ id: ingredientVariant.id }).from(ingredientVariant).where(eq(ingredientVariant.id, variantId));
  if (!v) return { ok: false, problemi: ["ingrediente non trovato"] };
  await db.insert(pantryStaple).values({ variantId }).onConflictDoNothing();
  return { ok: true };
}

export async function togliDaBaseFissa(variantId: number): Promise<void> {
  await db.delete(pantryStaple).where(eq(pantryStaple.variantId, variantId));
}
