/**
 * Accesso all'archivio delle ricette (ARCHITETTURA §3.1). Solo lato server: le azioni
 * che lo chiamano controllano la sessione. Il driver HTTP di Neon non ha transazioni
 * interattive: ogni scrittura composta è un unico `db.batch`, eseguito come transazione.
 */
import "server-only";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { daArchivio, pulisciRicetta, versoArchivio, type Origine, type RigaLetta } from "@/domain/archivio";
import { tempoTotale, type VoceArchivio } from "@/domain/filtri";
import { proprietaEffettive, type Proprieta4 } from "@/domain/gestione-ingredienti";
import { problemiRicetta } from "@/domain/regole";
import type { Attrezzo, Difficolta, Portata, Ricetta, Unita } from "@/domain/ricetta";
import { normalizzaNome } from "@/domain/testo";
import { db } from "./db";
import { caricaIndiceVarianti } from "./ingredienti";
import { cookingState, ingredientVariant, recipe, recipeIngredient, recipeStep, recipeTag, tag } from "./schema";

export type ModoSalvataggio =
  | { tipo: "nuova"; origine: Origine; linkOrigine: string | null; ricettaDiPartenzaId: number | null }
  | { tipo: "aggiorna"; id: number };

export type EsitoSalvataggio =
  | { ok: true; id: number }
  | { ok: false; problemi: string[]; mancanti: string[] };

export interface RicettaArchiviata {
  id: number;
  preferito: boolean;
  origine: Origine;
  linkOrigine: string | null;
  ricettaDiPartenza: { id: number; titolo: string } | null;
  creataIl: Date;
  modificataIl: Date;
  /** Proprietà effettive di ogni riga ingrediente, nello stesso ordine di `ricetta.ingredienti`. */
  proprietaRighe: Proprieta4[];
  ricetta: Ricetta;
}

/** Ricalcola contatore_uso (= numero di ricette che usano la variante) [D38]. */
const aggiornaContatori = (ids: number[]) =>
  db
    .update(ingredientVariant)
    .set({
      contatoreUso: sql`(select count(distinct ri.recipe_id)::int from recipe_ingredient ri where ri.variant_id = ${sql.raw(`"ingredient_variant"."id"`)})`,
    })
    .where(inArray(ingredientVariant.id, ids.length ? ids : [-1]));

/** Toglie i tag rimasti senza ricette, così non compaiono tra i suggerimenti. */
const togliTagOrfani = () => db.delete(tag).where(sql`not exists (select 1 from recipe_tag rt where rt.tag_id = ${tag.id})`);

async function idTag(nomi: string[]): Promise<number[]> {
  if (!nomi.length) return [];
  await db
    .insert(tag)
    .values(nomi.map((nome) => ({ nome })))
    .onConflictDoNothing();
  const righe = await db.select({ id: tag.id }).from(tag).where(inArray(sql`lower(${tag.nome})`, nomi));
  return righe.map((r) => r.id);
}

async function variantiDi(recipeId: number): Promise<number[]> {
  const righe = await db
    .selectDistinct({ id: recipeIngredient.variantId })
    .from(recipeIngredient)
    .where(eq(recipeIngredient.recipeId, recipeId));
  return righe.map((r) => r.id);
}

/**
 * Salva una ricetta nuova o aggiorna una esistente.
 * Prima ripulisce e controlla le regole; se ci sono problemi o ingredienti fuori elenco
 * non scrive nulla e li restituisce (la revisione li mostra all'utente).
 */
export async function salvaRicetta(dati: Ricetta, modo: ModoSalvataggio): Promise<EsitoSalvataggio> {
  const ricetta = pulisciRicetta(dati);
  const problemi = problemiRicetta(ricetta);
  if (problemi.length) return { ok: false, problemi, mancanti: [] };

  const indice = await caricaIndiceVarianti();
  const conversione = versoArchivio(ricetta, (nome) => indice.get(normalizzaNome(nome)));
  if (!conversione.ok) return { ok: false, problemi: [], mancanti: conversione.mancanti };
  const a = conversione.ricetta;

  let id: number;
  let variantiPrima: number[] = [];
  if (modo.tipo === "aggiorna") {
    const esiste = await db.select({ id: recipe.id }).from(recipe).where(eq(recipe.id, modo.id));
    if (!esiste.length) return { ok: false, problemi: ["la ricetta non esiste più"], mancanti: [] };
    id = modo.id;
    variantiPrima = await variantiDi(id);
  } else {
    if (modo.ricettaDiPartenzaId !== null) {
      const partenza = await db.select({ id: recipe.id }).from(recipe).where(eq(recipe.id, modo.ricettaDiPartenzaId));
      if (!partenza.length) modo = { ...modo, ricettaDiPartenzaId: null };
    }
    const { rows } = await db.execute<{ id: number }>(sql`select nextval(pg_get_serial_sequence('recipe', 'id'))::int as id`);
    id = rows[0].id;
  }
  const tagIds = await idTag(a.tag);

  const testata = {
    titolo: a.titolo,
    portata: a.portata,
    porzioniRiferimento: a.porzioniRiferimento,
    tempoPreparazioneMin: a.tempoPreparazioneMin,
    tempoCotturaMin: a.tempoCotturaMin,
    difficolta: a.difficolta,
    attrezzatura: a.attrezzatura,
    note: a.note,
  };
  const variantiDopo = a.ingredienti.map((r) => r.variantId);

  const preparazione =
    modo.tipo === "aggiorna"
      ? ([
          db.update(recipe).set({ ...testata, modificataIl: sql`now()` }).where(eq(recipe.id, id)),
          db.delete(recipeIngredient).where(eq(recipeIngredient.recipeId, id)),
          db.delete(recipeStep).where(eq(recipeStep.recipeId, id)),
          db.delete(recipeTag).where(eq(recipeTag.recipeId, id)),
          // Le spunte di oggi si riferiscono alle posizioni di prima: lo stato di cottura si azzera.
          db.delete(cookingState).where(eq(cookingState.recipeId, id)),
        ] as const)
      : ([
          db.insert(recipe).values({
            id,
            ...testata,
            origine: modo.origine,
            linkOrigine: modo.linkOrigine,
            ricettaDiPartenzaId: modo.ricettaDiPartenzaId,
          }),
        ] as const);

  await db.batch([
    ...preparazione,
    db.insert(recipeIngredient).values(a.ingredienti.map((r) => ({ ...r, recipeId: id }))),
    db.insert(recipeStep).values(a.passaggi.map((p) => ({ ...p, recipeId: id }))),
    ...(tagIds.length ? [db.insert(recipeTag).values(tagIds.map((tagId) => ({ recipeId: id, tagId })))] : []),
    aggiornaContatori([...new Set([...variantiPrima, ...variantiDopo])]),
    togliTagOrfani(),
  ] as unknown as Parameters<typeof db.batch>[0]);

  return { ok: true, id };
}

export async function eliminaRicetta(id: number): Promise<void> {
  const varianti = await variantiDi(id);
  await db.batch([db.delete(recipe).where(eq(recipe.id, id)), aggiornaContatori(varianti), togliTagOrfani()]);
}

export async function impostaPreferito(id: number, preferito: boolean): Promise<void> {
  await db.update(recipe).set({ preferito }).where(eq(recipe.id, id));
}

/** Data di ultima apertura, per "Aperte di recente" (fase 4). */
export async function segnaAperta(id: number): Promise<void> {
  await db.update(recipe).set({ apertaIl: sql`now()` }).where(eq(recipe.id, id));
}

/** Tutte le ricette in forma compatta, per la lista dell'archivio. */
export async function elencoRicette(): Promise<VoceArchivio[]> {
  const [ricette, tagRicette] = await Promise.all([
    db
      .select({
        id: recipe.id,
        titolo: recipe.titolo,
        portata: recipe.portata,
        preparazione: recipe.tempoPreparazioneMin,
        cottura: recipe.tempoCotturaMin,
        preferito: recipe.preferito,
        difficolta: recipe.difficolta,
        attrezzatura: recipe.attrezzatura,
      })
      .from(recipe),
    db.select({ recipeId: recipeTag.recipeId, nome: tag.nome }).from(recipeTag).innerJoin(tag, eq(tag.id, recipeTag.tagId)),
  ]);
  const tagPer = new Map<number, string[]>();
  for (const t of tagRicette) tagPer.set(t.recipeId, [...(tagPer.get(t.recipeId) ?? []), t.nome]);
  return ricette.map((r) => ({
    id: r.id,
    titolo: r.titolo,
    portata: r.portata as Portata,
    tempoTotaleMin: tempoTotale(r.preparazione, r.cottura),
    preferito: r.preferito,
    tag: (tagPer.get(r.id) ?? []).sort((a, b) => a.localeCompare(b, "it")),
    difficolta: r.difficolta as Difficolta | null,
    attrezzatura: r.attrezzatura as Attrezzo[],
  }));
}

const conTutto = {
  ingredienti: {
    with: {
      variante: {
        columns: { nome: true, glutine: true, lattosio: true, carnePesce: true, origineAnimale: true },
        with: { famiglia: { columns: { glutine: true, lattosio: true, carnePesce: true, origineAnimale: true } } },
      },
    },
  },
  passaggi: true,
  tag: { with: { tag: { columns: { nome: true } } } },
  ricettaDiPartenza: { columns: { id: true, titolo: true } },
} as const;

type RigaCompleta = NonNullable<Awaited<ReturnType<typeof leggiGrezza>>>;
const leggiGrezza = (id: number) => db.query.recipe.findFirst({ where: eq(recipe.id, id), with: conTutto });

function daRigaCompleta(r: RigaCompleta): RicettaArchiviata {
  const ordinati = [...r.ingredienti].sort((a, b) => a.posizione - b.posizione);
  // Proprietà effettive di ogni riga, nell'ordine degli ingredienti (per i facoltativi da omettere) [D34].
  const proprietaRighe = ordinati.map((x) => proprietaEffettive(x.variante.famiglia, x.variante));
  const ingredienti: RigaLetta[] = ordinati.map((x) => ({
    posizione: x.posizione,
    gruppo: x.gruppo,
    ingrediente: x.variante.nome,
    quantita: x.quantita,
    unita: x.unita as Unita | null,
    quantitaTesto: x.quantitaTesto,
    valoreOriginale: x.valoreOriginale,
    nota: x.nota,
    facoltativo: x.facoltativo,
  }));
  return {
    id: r.id,
    preferito: r.preferito,
    origine: r.origine as Origine,
    linkOrigine: r.linkOrigine,
    ricettaDiPartenza: r.ricettaDiPartenza ?? null,
    creataIl: r.creataIl,
    modificataIl: r.modificataIl,
    proprietaRighe,
    ricetta: daArchivio({
      titolo: r.titolo,
      portata: r.portata as Portata,
      porzioniRiferimento: r.porzioniRiferimento,
      tempoPreparazioneMin: r.tempoPreparazioneMin,
      tempoCotturaMin: r.tempoCotturaMin,
      difficolta: r.difficolta as Difficolta | null,
      attrezzatura: r.attrezzatura as Attrezzo[],
      note: r.note,
      ingredienti,
      passaggi: r.passaggi,
      tag: r.tag.map((t) => t.tag.nome),
    }),
  };
}

/** Una ricetta completa, o null se non esiste. */
export async function leggiRicetta(id: number): Promise<RicettaArchiviata | null> {
  const r = await leggiGrezza(id);
  return r ? daRigaCompleta(r) : null;
}

/** Tutte le ricette complete, per la copia offline (fase 10). */
export async function tutteLeRicette(): Promise<RicettaArchiviata[]> {
  const righe = await db.query.recipe.findMany({ with: conTutto, orderBy: (r, { asc }) => [asc(r.titolo)] });
  return righe.map(daRigaCompleta);
}

/** Tag già usati, i più frequenti prima, con il numero di ricette. */
export async function tagUsati(): Promise<{ nome: string; ricette: number }[]> {
  const n = sql<number>`count(${recipeTag.recipeId})::int`;
  return db
    .select({ nome: tag.nome, ricette: n })
    .from(tag)
    .innerJoin(recipeTag, eq(recipeTag.tagId, tag.id))
    .groupBy(tag.id, tag.nome)
    .orderBy(desc(n), tag.nome);
}

