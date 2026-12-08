"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { richiediSessione } from "@/auth/sessione";
import { salvaStileCucina, salvaTetto, TETTO_MASSIMO_EUR } from "@/data/impostazioni";

export async function salvaStileCucinaAzione(testo: unknown): Promise<boolean> {
  await richiediSessione();
  const t = z.string().max(2000).safeParse(testo);
  if (!t.success) return false;
  await salvaStileCucina(t.data);
  revalidatePath("/impostazioni", "layout");
  return true;
}

export async function salvaTettoAzione(eur: unknown): Promise<boolean> {
  await richiediSessione();
  const n = z.number().int().min(0).max(TETTO_MASSIMO_EUR).safeParse(eur);
  if (!n.success) return false;
  await salvaTetto(n.data);
  revalidatePath("/", "layout");
  return true;
}
