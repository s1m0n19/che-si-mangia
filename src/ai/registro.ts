import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/data/db";
import { inizioMese } from "@/domain/tetto";
import { TETTO } from "./config";
import type { Compito } from "./tipi";
import { aiUsage, settings } from "@/data/schema";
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

/** Tetto mensile in euro dalle impostazioni [D99]; 3 € se non ancora impostato. */
export async function tettoImpostatoEur(): Promise<number> {
  const [r] = await db.select({ tetto: settings.tettoEur }).from(settings).where(eq(settings.id, 1));
  return r?.tetto ?? TETTO.tettoEur;
}

export interface ConsumoCompito {
  compito: Compito;
  /** Richieste (una per compito, anche se ritentata). */
  richieste: number;
  spesaUsd: number;
}

/** Consumo del mese in corso per tipo di compito, per la pagina "Stile di cucina e IA". */
export async function consumoDelMese(adesso = new Date()): Promise<ConsumoCompito[]> {
  const righe = await db
    .select({
      compito: aiUsage.compito,
      richieste: sql<number>`count(*) filter (where ${aiUsage.tentativo} = 1)::int`,
      spesaUsd: sql<number>`coalesce(sum(${aiUsage.costoUsd}), 0)::float`,
    })
    .from(aiUsage)
    .where(gte(aiUsage.creatoIl, inizioMese(adesso)))
    .groupBy(aiUsage.compito);
  return righe.map((r) => ({ ...r, compito: r.compito as Compito }));
}

/** Spesa dei mesi precedenti (il più recente per primo), in dollari. */
export async function spesaMesiPrecedenti(quanti = 2, adesso = new Date()): Promise<{ inizio: Date; spesaUsd: number }[]> {
  const out: { inizio: Date; spesaUsd: number }[] = [];
  let fine = inizioMese(adesso);
  for (let i = 0; i < quanti; i++) {
    const inizio = inizioMese(new Date(fine.getTime() - 1));
    const [r] = await db
      .select({ totale: sql<number>`coalesce(sum(${aiUsage.costoUsd}), 0)::float` })
      .from(aiUsage)
      .where(and(gte(aiUsage.creatoIl, inizio), lt(aiUsage.creatoIl, fine)));
    out.push({ inizio, spesaUsd: r?.totale ?? 0 });
    fine = inizio;
  }
  return out;
}
