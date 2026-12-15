/**
 * Copia dei dati per la ricerca nel browser (ARCHITETTURA §4.1, D74, D79): ricette ridotte
 * all'essenziale, catalogo degli ingredienti con proprietà risolte, voci per l'autocompletamento,
 * base fissa. Poche decine di KB anche con centinaia di ricette. Solo lato server.
 */
import "server-only";
import { tempoTotale } from "@/domain/filtri";
import { eGenerica, proprietaEffettive, vociRicerca } from "@/domain/gestione-ingredienti";
import type { Attrezzo, Difficolta, Portata } from "@/domain/ricetta";
import type { IngredienteRicerca, RicettaRicerca } from "@/domain/ricerca";
import type { VoceIngrediente } from "@/domain/suggerimenti";
import { leggiBaseFissa } from "./base-fissa";
import { db } from "./db";
import { datiElenco } from "./gestione-ingredienti";
import { recipe, recipeIngredient } from "./schema";

export interface DatiRicerca {
  ricette: RicettaRicerca[];
  catalogo: IngredienteRicerca[];
  voci: VoceIngrediente[];
  base: number[];
}

export async function datiRicerca(): Promise<DatiRicerca> {
  const [d, base, ricette, righe] = await Promise.all([
    datiElenco(),
    leggiBaseFissa(),
    db
      .select({
        id: recipe.id,
        titolo: recipe.titolo,
        portata: recipe.portata,
        preparazione: recipe.tempoPreparazioneMin,
        cottura: recipe.tempoCotturaMin,
        preferito: recipe.preferito,
        apertaIl: recipe.apertaIl,
        difficolta: recipe.difficolta,
        attrezzatura: recipe.attrezzatura,
      })
      .from(recipe),
    db
      .select({ recipeId: recipeIngredient.recipeId, variantId: recipeIngredient.variantId, facoltativo: recipeIngredient.facoltativo })
      .from(recipeIngredient),
  ]);
  const famiglia = new Map(d.famiglie.map((f) => [f.id, f]));
  const righePer = new Map<number, RicettaRicerca["righe"]>();
  for (const r of righe) righePer.set(r.recipeId, [...(righePer.get(r.recipeId) ?? []), { variantId: r.variantId, facoltativo: r.facoltativo }]);

  return {
    ricette: ricette.map((r) => ({
      id: r.id,
      titolo: r.titolo,
      portata: r.portata as Portata,
      tempoTotaleMin: tempoTotale(r.preparazione, r.cottura),
      preferito: r.preferito,
      apertaIl: r.apertaIl?.getTime() ?? null,
      difficolta: r.difficolta as Difficolta | null,
      attrezzatura: r.attrezzatura as Attrezzo[],
      righe: righePer.get(r.id) ?? [],
    })),
    catalogo: d.varianti.map((v) => ({
      variantId: v.id,
      familyId: v.familyId,
      nome: v.nome,
      generica: eGenerica(v, d.famiglie),
      proprieta: proprietaEffettive(famiglia.get(v.familyId)!, v),
    })),
    voci: vociRicerca(d),
    base,
  };
}
