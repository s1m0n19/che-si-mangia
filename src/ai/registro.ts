import { gte, sql } from "drizzle-orm";
import { db } from "@/data/db";
import { inizioMese } from "@/domain/tetto";
import { aiUsage } from "@/data/schema";
import type { RegistrazioneUso } from "./tipi";

/** Scrive una chiamata in ai_usage. Un errore di registrazione non blocca il compito. */
export async function registraUso(r: RegistrazioneUso): Promise<void> {
  try {
    await db.insert(aiUsage).values({
      compito: r.compito,
      fornitore: r.fornitore,
      modello: r.modello,
      tentativo: r.tentativo,
      esito: r.esito,
      tokenIngresso: r.uso.ingresso,
      tokenIngressoCache: r.uso.ingressoCache,
      tokenUscita: r.uso.uscita,
      costoUsd: Number.isNaN(r.costoUsd) ? null : r.costoUsd,
      durataMs: r.durataMs,
    });
  } catch (errore) {
    console.error("Registrazione ai_usage non riuscita", errore);
  }
}

/** Spesa stimata del mese in corso (fuso di Roma), in dollari [D53]. */
export async function spesaDelMeseUsd(adesso = new Date()): Promise<number> {
  const [r] = await db
    .select({ totale: sql<number>`coalesce(sum(${aiUsage.costoUsd}), 0)::float` })
    .from(aiUsage)
    .where(gte(aiUsage.creatoIl, inizioMese(adesso)));
  return r?.totale ?? 0;
}
