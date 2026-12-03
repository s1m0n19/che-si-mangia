/**
 * Proposte di classificazione per gli ingredienti nuovi trovati dall'IA (fase 5, D23, D34, D95):
 * diventano il riepilogo "Ingredienti nuovi" in cima alla revisione, da confermare.
 */
import type { Categoria, Proprieta } from "./ingredienti";
import { famigliaProbabile } from "./revisione";
import type { ClassificazioneIngrediente, Ricetta } from "./ricetta";
import type { FamigliaPerRevisione, VoceIngrediente } from "./suggerimenti";
import { normalizzaNome } from "./testo";

export interface PropostaIngrediente {
  /** Nome come compare nella riga della ricetta. */
  nome: string;
  famiglia: { tipo: "esistente"; id: number; nome: string; categoria: string } | { tipo: "nuova"; categoria: Categoria };
  proprieta: Record<Proprieta, boolean>;
}

/** Lattosio e carne/pesce implicano l'origine animale (stessa regola della revisione e dell'elenco). */
function coerenti(p: Record<Proprieta, boolean>): Record<Proprieta, boolean> {
  return { ...p, origineAnimale: p.origineAnimale || p.lattosio || p.carnePesce };
}

/**
 * Una proposta per ogni ingrediente della ricetta che non è nell'elenco (`riconosciuti`).
 * La famiglia indicata dall'IA si collega, nell'ordine, a: una famiglia con quel nome;
 * la famiglia di una variante o di un sinonimo con quel nome; la famiglia il cui nome compare
 * nel nome dell'ingrediente. Altrimenti si propone una famiglia nuova con la categoria dell'IA.
 * Gli ingredienti senza classificazione restano senza proposta (si classificano a mano).
 */
export function proposteIngredientiNuovi(
  ricetta: Ricetta,
  classificazione: ClassificazioneIngrediente[],
  riconosciuti: Set<string>,
  famiglie: FamigliaPerRevisione[],
  voci: VoceIngrediente[],
): PropostaIngrediente[] {
  const perNome = new Map(famiglie.map((f) => [normalizzaNome(f.nome), f]));
  const famigliaDiVoce = new Map<string, FamigliaPerRevisione>();
  for (const v of voci) {
    const f = perNome.get(normalizzaNome(v.famiglia));
    if (!f) continue;
    for (const n of [v.nome, ...v.sinonimi]) famigliaDiVoce.set(normalizzaNome(n), f);
  }

  const visti = new Set<string>();
  const out: PropostaIngrediente[] = [];
  for (const riga of ricetta.ingredienti) {
    const n = normalizzaNome(riga.ingrediente);
    if (!n || riconosciuti.has(n) || visti.has(n)) continue;
    visti.add(n);
    const c = classificazione.find((x) => normalizzaNome(x.ingrediente) === n);
    if (!c) continue;
    const nf = normalizzaNome(c.famiglia);
    const f = perNome.get(nf) ?? famigliaDiVoce.get(nf) ?? famigliaProbabile(riga.ingrediente, famiglie);
    out.push({
      nome: riga.ingrediente.trim(),
      famiglia: f ? { tipo: "esistente", id: f.id, nome: f.nome, categoria: f.categoria } : { tipo: "nuova", categoria: c.categoria },
      proprieta: coerenti({ glutine: c.glutine, lattosio: c.lattosio, carnePesce: c.carnePesce, origineAnimale: c.origineAnimale }),
    });
  }
  return out;
}
