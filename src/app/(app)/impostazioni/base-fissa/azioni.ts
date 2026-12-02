"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { richiediSessione } from "@/auth/sessione";
import { aggiungiABaseFissa, togliDaBaseFissa } from "@/data/base-fissa";

const Id = z.number().int().positive();

export async function aggiungiABaseFissaAzione(variantId: unknown) {
  await richiediSessione();
  const v = Id.safeParse(variantId);
  if (!v.success) return { ok: false as const, problemi: ["dati non validi"] };
  const esito = await aggiungiABaseFissa(v.data);
  if (esito.ok) revalidatePath("/", "layout");
  return esito;
}

export async function togliDaBaseFissaAzione(variantId: unknown) {
  await richiediSessione();
  const v = Id.safeParse(variantId);
  if (!v.success) return;
  await togliDaBaseFissa(v.data);
  revalidatePath("/", "layout");
}
