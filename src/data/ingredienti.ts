/**
 * Accesso all'elenco degli ingredienti (ARCHITETTURA §3.2). Solo lato server.
 */
import "server-only";
import { sql } from "drizzle-orm";
import { indiceVarianti } from "@/domain/archivio";
import type { Proprieta } from "@/domain/ingredienti";
import { nomeIngrediente, problemiNuovoIngrediente, proprietaDaSalvare, type NuovoIngrediente } from "@/domain/nuovo-ingrediente";
import type { VoceIngrediente } from "@/domain/suggerimenti";
import { normalizzaNome } from "@/domain/testo";
import { db } from "./db";
import { ingredientFamily, ingredientSynonym, ingredientVariant } from "./schema";

export interface FamigliaPerRevisione {
  id: number;
  nome: string;
  categoria: string;
  proprieta: Record<Proprieta, boolean>;
}

/** Quanto serve alla revisione: le varianti per l'autocompletamento e le famiglie per classificare. */
export interface ElencoPerRevisione {
  voci: VoceIngrediente[];
  famiglie: FamigliaPerRevisione[];
}

async function leggiTutto() {
  const [famiglie, varianti, sinonimi] = await Promise.all([
    db.select().from(ingredientFamily),
    db.select().from(ingredientVariant),
    db.select().from(ingredientSynonym),
  ]);
  return { famiglie, varianti, sinonimi };
}

/** Indice nome normalizzato → id della variante (varianti, sinonimi, famiglie). */
export async function caricaIndiceVarianti(): Promise<Map<string, number>> {
  return indiceVarianti(await leggiTutto());
}

export async function elencoPerRevisione(): Promise<ElencoPerRevisione> {
  const { famiglie, varianti, sinonimi } = await leggiTutto();
  const famigliaDi = new Map(famiglie.map((f) => [f.id, f]));
  const sinonimiDi = new Map<number, string[]>();
  for (const s of sinonimi) if (s.variantId !== null) sinonimiDi.set(s.variantId, [...(sinonimiDi.get(s.variantId) ?? []), s.testo]);
  // I sinonimi di famiglia vanno sulla variante generica (stesso nome della famiglia) [D69, D89].
  for (const s of sinonimi) {
    if (s.familyId === null) continue;
    const f = famigliaDi.get(s.familyId);
    const generica = varianti.find((v) => v.familyId === s.familyId && normalizzaNome(v.nome) === normalizzaNome(f?.nome ?? ""));
    if (generica) sinonimiDi.set(generica.id, [...(sinonimiDi.get(generica.id) ?? []), s.testo]);
  }
  return {
    voci: varianti.map((v) => {
      const f = famigliaDi.get(v.familyId)!;
      return { id: v.id, nome: v.nome, famiglia: f.nome, categoria: f.categoria, usi: v.contatoreUso, sinonimi: sinonimiDi.get(v.id) ?? [] };
    }),
    famiglie: famiglie
      .map((f) => ({
        id: f.id,
        nome: f.nome,
        categoria: f.categoria,
        proprieta: { glutine: f.glutine, lattosio: f.lattosio, carnePesce: f.carnePesce, origineAnimale: f.origineAnimale },
      }))
      .sort((a, b) => a.nome.localeCompare(b.nome, "it")),
  };
}

export type EsitoNuovoIngrediente = { ok: true; voce: VoceIngrediente } | { ok: false; problemi: string[] };

/**
 * Aggiunge all'elenco un ingrediente creato dalla revisione [D23, D34]:
 * in una famiglia esistente, o come famiglia nuova con la sua variante generica [D89].
 */
export async function creaIngrediente(n: NuovoIngrediente): Promise<EsitoNuovoIngrediente> {
  const tutto = await leggiTutto();
  const presenti = new Set(indiceVarianti(tutto).keys());
  for (const f of tutto.famiglie) presenti.add(normalizzaNome(f.nome));
  const problemi = problemiNuovoIngrediente(n, presenti);
  if (problemi.length) return { ok: false, problemi };

  const nome = nomeIngrediente(n.nome);
  const scelte = { glutine: n.glutine, lattosio: n.lattosio, carnePesce: n.carnePesce, origineAnimale: n.origineAnimale };

  if (n.famiglia.tipo === "esistente") {
    const famigliaId = n.famiglia.id;
    const f = tutto.famiglie.find((x) => x.id === famigliaId);
    if (!f) return { ok: false, problemi: ["la famiglia scelta non esiste"] };
    const [v] = await db
      .insert(ingredientVariant)
      .values({ familyId: f.id, nome, ...proprietaDaSalvare(f, scelte) })
      .returning({ id: ingredientVariant.id });
    return { ok: true, voce: { id: v.id, nome, famiglia: f.nome, categoria: f.categoria, usi: 0, sinonimi: [] } };
  }

  // Famiglia nuova con lo stesso nome: due inserimenti nello stesso batch, con l'id preso prima.
  const { rows } = await db.execute<{ id: number }>(sql`select nextval(pg_get_serial_sequence('ingredient_family', 'id'))::int as id`);
  const famigliaId = rows[0].id;
  const [, [v]] = await db.batch([
    db.insert(ingredientFamily).values({ id: famigliaId, nome, categoria: n.famiglia.categoria, ...scelte }),
    db.insert(ingredientVariant).values({ familyId: famigliaId, nome }).returning({ id: ingredientVariant.id }),
  ]);
  return { ok: true, voce: { id: v.id, nome, famiglia: nome, categoria: n.famiglia.categoria, usi: 0, sinonimi: [] } };
}

