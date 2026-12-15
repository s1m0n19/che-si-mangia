/**
 * Lettura completa dell'archivio per l'export [RF-70, ARCHITETTURA §5.1]. Solo lato server.
 * Esclusi per scelta: stato di cottura, idee e consumi IA, dati di accesso.
 */
import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/data/db";
import { ingredientFamily, ingredientSynonym, ingredientVariant, pantryStaple, recipe, recipeIngredient, recipeStep, recipeTag, settings, tag } from "@/data/schema";
import type { Origine } from "@/domain/archivio";
import type { DatiExport, RicettaExport } from "@/domain/esportazione";
import type { Attrezzo, Difficolta, Portata, Unita } from "@/domain/ricetta";

const iso = (d: Date) => d.toISOString();

export async function leggiDatiExport(): Promise<DatiExport> {
  const [famiglie, varianti, sinonimi, tag_, ricette, righe, passaggi, legamiTag, base, [imp]] = await db.batch([
    db.select().from(ingredientFamily).orderBy(asc(ingredientFamily.id)),
    db.select().from(ingredientVariant).orderBy(asc(ingredientVariant.id)),
    db.select().from(ingredientSynonym).orderBy(asc(ingredientSynonym.id)),
    db.select().from(tag).orderBy(asc(tag.nome)),
    db.select().from(recipe).orderBy(asc(recipe.id)),
    db.select().from(recipeIngredient).orderBy(asc(recipeIngredient.recipeId), asc(recipeIngredient.posizione)),
    db.select().from(recipeStep).orderBy(asc(recipeStep.recipeId), asc(recipeStep.posizione)),
    db.select({ recipeId: recipeTag.recipeId, tagId: recipeTag.tagId }).from(recipeTag).innerJoin(tag, eq(tag.id, recipeTag.tagId)).orderBy(asc(tag.nome)),
    db.select({ variantId: pantryStaple.variantId }).from(pantryStaple).orderBy(asc(pantryStaple.variantId)),
    db.select({ stileCucina: settings.stileCucina, tettoEur: settings.tettoEur }).from(settings).where(eq(settings.id, 1)),
  ]);

  const perRicetta = <T extends { recipeId: number }>(xs: T[]) => {
    const m = new Map<number, T[]>();
    for (const x of xs) m.set(x.recipeId, [...(m.get(x.recipeId) ?? []), x]);
    return m;
  };
  const righePer = perRicetta(righe);
  const passaggiPer = perRicetta(passaggi);
  const tagPer = perRicetta(legamiTag);

  return {
    ricette: ricette.map(
      (r): RicettaExport => ({
        id: r.id,
        titolo: r.titolo,
        portata: r.portata as Portata,
        porzioni: r.porzioniRiferimento,
        tempoPreparazioneMin: r.tempoPreparazioneMin,
        tempoCotturaMin: r.tempoCotturaMin,
        difficolta: r.difficolta as Difficolta | null,
        attrezzatura: r.attrezzatura as Attrezzo[],
        note: r.note,
        preferito: r.preferito,
        origine: r.origine as Origine,
        linkOrigine: r.linkOrigine,
        ricettaDiPartenzaId: r.ricettaDiPartenzaId,
        creataIl: iso(r.creataIl),
        modificataIl: iso(r.modificataIl),
        apertaIl: r.apertaIl ? iso(r.apertaIl) : null,
        tag: (tagPer.get(r.id) ?? []).map((t) => t.tagId),
        ingredienti: (righePer.get(r.id) ?? []).map((x) => ({
          gruppo: x.gruppo,
          varianteId: x.variantId,
          quantita: x.quantita,
          unita: x.unita as Unita | null,
          quantitaTesto: x.quantitaTesto,
          valoreOriginale: x.valoreOriginale,
          nota: x.nota,
          facoltativo: x.facoltativo,
        })),
        passaggi: (passaggiPer.get(r.id) ?? []).map((p) => p.testo),
      }),
    ),
    ingredienti: {
      famiglie: famiglie.map((f) => ({
        id: f.id,
        nome: f.nome,
        categoria: f.categoria,
        glutine: f.glutine,
        lattosio: f.lattosio,
        carnePesce: f.carnePesce,
        origineAnimale: f.origineAnimale,
        creatoIl: iso(f.creatoIl),
      })),
      varianti: varianti.map((v) => ({
        id: v.id,
        famigliaId: v.familyId,
        nome: v.nome,
        glutine: v.glutine,
        lattosio: v.lattosio,
        carnePesce: v.carnePesce,
        origineAnimale: v.origineAnimale,
        creatoIl: iso(v.creatoIl),
      })),
      sinonimi: sinonimi.map((s) => ({ id: s.id, testo: s.testo, varianteId: s.variantId, famigliaId: s.familyId })),
    },
    tag: tag_.map((t) => ({ id: t.id, nome: t.nome })),
    baseFissa: base.map((b) => b.variantId),
    impostazioni: imp ?? { stileCucina: "", tettoEur: 3 },
  };
}

/** Segna l'export completo appena scaricato (per il promemoria). */
export async function segnaUltimoExport(): Promise<void> {
  await db
    .insert(settings)
    .values({ id: 1, ultimoExportIl: sql`now()` })
    .onConflictDoUpdate({ target: settings.id, set: { ultimoExportIl: sql`now()` } });
}

/** Data dell'ultimo export completo, numero di ricette e ricette aggiunte da allora (pagina e promemoria). */
export async function statoCopia(): Promise<{ ultimoExportIl: Date | null; ricette: number; nuove: number }> {
  const [s] = await db.select({ ultimoExportIl: settings.ultimoExportIl }).from(settings).where(eq(settings.id, 1));
  const ultimo = s?.ultimoExportIl ?? null;
  const [n] = await db
    .select({
      ricette: sql<number>`count(*)::int`,
      nuove: ultimo ? sql<number>`(count(*) filter (where ${recipe.creataIl} > ${ultimo.toISOString()}::timestamptz))::int` : sql<number>`count(*)::int`,
    })
    .from(recipe);
  return { ultimoExportIl: ultimo, ricette: n?.ricette ?? 0, nuove: n?.nuove ?? 0 };
}
