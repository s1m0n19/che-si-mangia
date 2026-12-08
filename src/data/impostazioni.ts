/**
 * Impostazioni (riga unica): stile di cucina e tetto di spesa [D35, D99]. Solo lato server.
 */
import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "./db";
import { settings } from "./schema";

export interface Impostazioni {
  stileCucina: string;
  tettoEur: number;
}

export const TETTO_MASSIMO_EUR = 20;

export async function leggiImpostazioni(): Promise<Impostazioni> {
  const [r] = await db.select({ stileCucina: settings.stileCucina, tettoEur: settings.tettoEur }).from(settings).where(eq(settings.id, 1));
  return r ?? { stileCucina: "", tettoEur: 3 };
}

async function salva(valori: Partial<Impostazioni>): Promise<void> {
  await db
    .insert(settings)
    .values({ id: 1, ...valori })
    .onConflictDoUpdate({ target: settings.id, set: { ...valori, aggiornatoIl: sql`now()` } });
}

/** Testo libero sullo stile di cucina, inviato all'IA come contesto [RF-61]. */
export async function salvaStileCucina(testo: string): Promise<void> {
  await salva({ stileCucina: testo.trim().slice(0, 2000) });
}

/** Tetto mensile in euro interi, da 0 a 20 [D99]. */
export async function salvaTetto(eur: number): Promise<void> {
  await salva({ tettoEur: Math.min(TETTO_MASSIMO_EUR, Math.max(0, Math.round(eur))) });
}
