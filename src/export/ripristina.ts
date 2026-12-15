/**
 * Ripristino completo da un file di export [RF-72, CA-15, ARCHITETTURA §5.2]. Solo lato server.
 * Il file arriva già convalidato (`leggiFileExport`). Tutto avviene in un unico `db.batch`, eseguito
 * come transazione: se un'istruzione fallisce, l'archivio resta com'era.
 */
import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/data/db";
import {
  aiIdea,
  cookingState,
  ingredientFamily,
  ingredientSynonym,
  ingredientVariant,
  pantryStaple,
  recipe,
  recipeIngredient,
  recipeStep,
  recipeTag,
  settings,
  shoppingItem,
  tag,
} from "@/data/schema";
import type { DatiExport } from "@/domain/esportazione";

/** Righe per istruzione: lontano dal limite di parametri di Postgres anche con tante colonne. */
const BLOCCO = 400;

function aBlocchi<T>(righe: T[]): T[][] {
  const blocchi: T[][] = [];
  for (let i = 0; i < righe.length; i += BLOCCO) blocchi.push(righe.slice(i, i + BLOCCO));
  return blocchi;
}

/** Tabelle con id seriale: dopo il ripristino la sequenza riparte dal massimo. */
const SERIALI = ["ingredient_family", "ingredient_variant", "ingredient_synonym", "tag", "recipe", "recipe_ingredient", "recipe_step", "pantry_staple"];

export async function ripristinaArchivio(d: DatiExport): Promise<void> {
  const data = (s: string) => new Date(s);
  const istruzioni: unknown[] = [];
  const inserisci = <T>(righe: T[], crea: (blocco: T[]) => unknown) => aBlocchi(righe).forEach((b) => istruzioni.push(crea(b)));

  // 1. Svuota l'archivio (ordine dei collegamenti). Lo stato di cottura del giorno e la lista della spesa si azzerano.
  istruzioni.push(
    db.delete(cookingState),
    db.delete(shoppingItem),
    db.delete(pantryStaple),
    db.delete(recipeTag),
    db.delete(recipeIngredient),
    db.delete(recipeStep),
    db.delete(recipe),
    db.delete(tag),
    db.delete(ingredientSynonym),
    db.delete(ingredientVariant),
    db.delete(ingredientFamily),
  );
  // Le idee recenti già salvate puntavano a ricette dell'archivio sostituito: perdono la ricetta generata.
  istruzioni.push(
    db.update(aiIdea).set({
      ricette: sql`coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(${aiIdea.ricette}) e where e.value->'salvataCome' = 'null'::jsonb), '{}'::jsonb)`,
    }),
  );

  // 2. Reinserisce tutto con gli id originali.
  const { famiglie, varianti, sinonimi } = d.ingredienti;
  inserisci(famiglie, (b) => db.insert(ingredientFamily).values(b.map((f) => ({ ...f, creatoIl: data(f.creatoIl) }))));
  inserisci(varianti, (b) =>
    db.insert(ingredientVariant).values(
      b.map(({ famigliaId, creatoIl, ...v }) => ({ ...v, familyId: famigliaId, creatoIl: data(creatoIl), contatoreUso: 0 })),
    ),
  );
  inserisci(sinonimi, (b) => db.insert(ingredientSynonym).values(b.map((s) => ({ id: s.id, testo: s.testo, variantId: s.varianteId, familyId: s.famigliaId }))));
  inserisci(d.tag, (b) => db.insert(tag).values(b));
  // La ricetta di partenza si collega dopo, quando ci sono tutte.
  inserisci(d.ricette, (b) =>
    db.insert(recipe).values(
      b.map((r) => ({
        id: r.id,
        titolo: r.titolo,
        portata: r.portata,
        porzioniRiferimento: r.porzioni,
        tempoPreparazioneMin: r.tempoPreparazioneMin,
        tempoCotturaMin: r.tempoCotturaMin,
        difficolta: r.difficolta,
        attrezzatura: r.attrezzatura,
        note: r.note,
        preferito: r.preferito,
        origine: r.origine,
        linkOrigine: r.linkOrigine,
        ricettaDiPartenzaId: null,
        creataIl: data(r.creataIl),
        modificataIl: data(r.modificataIl),
        apertaIl: r.apertaIl ? data(r.apertaIl) : null,
      })),
    ),
  );
  const righe = d.ricette.flatMap((r) =>
    r.ingredienti.map(({ varianteId, ...x }, posizione) => ({ ...x, variantId: varianteId, recipeId: r.id, posizione })),
  );
  inserisci(righe, (b) => db.insert(recipeIngredient).values(b));
  const passaggi = d.ricette.flatMap((r) => r.passaggi.map((testo, posizione) => ({ recipeId: r.id, posizione, testo })));
  inserisci(passaggi, (b) => db.insert(recipeStep).values(b));
  const legami = d.ricette.flatMap((r) => r.tag.map((tagId) => ({ recipeId: r.id, tagId })));
  inserisci(legami, (b) => db.insert(recipeTag).values(b));
  inserisci(d.baseFissa, (b) => db.insert(pantryStaple).values(b.map((variantId) => ({ variantId }))));

  const partenze = d.ricette.filter((r) => r.ricettaDiPartenzaId !== null);
  aBlocchi(partenze).forEach((b) => {
    const valori: SQL = sql.join(
      b.map((r) => sql`(${r.id}::int, ${r.ricettaDiPartenzaId}::int)`),
      sql`, `,
    );
    istruzioni.push(db.execute(sql`update recipe set ricetta_di_partenza_id = v.p from (values ${valori}) as v(id, p) where recipe.id = v.id`));
  });

  // 3. Contatori d'uso [D38], impostazioni (la data dell'ultimo export resta), sequenze.
  istruzioni.push(
    db.update(ingredientVariant).set({
      contatoreUso: sql`(select count(distinct ri.recipe_id)::int from recipe_ingredient ri where ri.variant_id = ${sql.raw(`"ingredient_variant"."id"`)})`,
    }),
    db
      .insert(settings)
      .values({ id: 1, ...d.impostazioni })
      .onConflictDoUpdate({ target: settings.id, set: { ...d.impostazioni, aggiornatoIl: sql`now()` } }),
    ...SERIALI.map((t) => db.execute(sql`select setval(pg_get_serial_sequence(${t}, 'id'), coalesce((select max(id) from ${sql.identifier(t)}), 0) + 1, false)`)),
  );

  await db.batch(istruzioni as unknown as Parameters<typeof db.batch>[0]);
}

/** Ricette attuali (id e titolo) e conteggi, per l'anteprima del ripristino. */
export async function archivioAttuale(): Promise<{ ricette: { id: number; titolo: string }[]; varianti: number; tag: number; baseFissa: number }> {
  const [ricette, [n]] = await db.batch([
    db.select({ id: recipe.id, titolo: recipe.titolo }).from(recipe).orderBy(recipe.titolo),
    db.select({
      varianti: sql<number>`(select count(*)::int from ingredient_variant)`,
      tag: sql<number>`(select count(*)::int from tag)`,
      baseFissa: sql<number>`(select count(*)::int from pantry_staple)`,
    }).from(sql`(select 1) as uno`),
  ]);
  return { ricette, varianti: n.varianti, tag: n.tag, baseFissa: n.baseFissa };
}
