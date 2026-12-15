/**
 * Lista della spesa (fase 8, D101): righe da comprare proposte da una ricetta o dai mancanti della
 * ricerca, somma per ingrediente e unità, quantità leggibili, raggruppamento per categoria, testo
 * da inviare. Logica pura, con test; la lista vive nel database (tabella `shopping_item`).
 */
import { formattaNumero, formattaQuantita } from "./formato";
import { CATEGORIE } from "./ingredienti";
import { righePerPersone } from "./porzioni";
import type { Unita } from "./ricetta";
import { normalizzaNome } from "./testo";

/** Riga di una ricetta, con quello che serve per la spesa. */
export interface RigaPerSpesa {
  variantId: number;
  familyId: number;
  nome: string;
  /** Variante generica: sta per tutta la famiglia [D92]. */
  generica: boolean;
  quantita: number | null;
  unita: Unita | null;
  quantitaTesto: string | null;
  facoltativo: boolean;
}

/** Variante della base fissa, con la sua famiglia. */
export interface VoceBase {
  variantId: number;
  familyId: number;
  generica: boolean;
}

/** Da dove arriva una quantità in lista: "Parmigiana" e "80 g". */
export interface Provenienza {
  titolo: string;
  testo: string;
}

export interface VoceNuova {
  variantId: number;
  quantita: number | null;
  unita: Unita | null;
  quantitaTesto: string | null;
  provenienze: Provenienza[];
}

export interface VoceLista extends VoceNuova {
  id: number;
  nome: string;
  categoria: string;
  spuntata: boolean;
}

/** "q.b.", "a piacere", "quanto basta": non si comprano a dose, restano fuori dalla lista. */
export function aPiacere(quantitaTesto: string | null): boolean {
  if (quantitaTesto === null) return false;
  return /^(q\.?\s*b\.?|quanto basta|a piacere|a gusto|qualche goccia)$/i.test(quantitaTesto.trim());
}

/** In base fissa: la stessa variante, la generica della famiglia, o qualsiasi variante se la riga chiede la generica [D91, D92]. */
export function inBaseFissa(r: Pick<RigaPerSpesa, "variantId" | "familyId" | "generica">, base: VoceBase[]): boolean {
  return base.some((b) => b.variantId === r.variantId || (b.familyId === r.familyId && (b.generica || r.generica)));
}

export interface Proposta {
  indice: number;
  nome: string;
  quantita: string;
  /** Spuntata all'apertura: no per base fissa e facoltativi. */
  preselezionata: boolean;
  motivo: "base fissa" | "facoltativo" | null;
}

/** Righe proposte dalla pagina ricetta, per le persone scelte; le righe "q.b." non compaiono. */
export function proposteDaRicetta(righe: RigaPerSpesa[], base: VoceBase[], porzioni: number, persone: number): Proposta[] {
  return righePerPersone(righe, porzioni, persone).flatMap((r, indice) => {
    if (aPiacere(r.quantitaTesto)) return [];
    const motivo = inBaseFissa(r, base) ? "base fissa" : r.facoltativo ? "facoltativo" : null;
    return [{ indice, nome: r.nome, quantita: formattaQuantita(r), preselezionata: motivo === null, motivo }];
  });
}

/** Voci da aggiungere per le righe scelte (per indice), ricalcolate per le persone. */
export function vociDaRighe(righe: RigaPerSpesa[], porzioni: number, persone: number, indici: number[], titolo: string): VoceNuova[] {
  const scelte = new Set(indici);
  return righePerPersone(righe, porzioni, persone).flatMap((r, i) =>
    scelte.has(i) && !aPiacere(r.quantitaTesto)
      ? [{ variantId: r.variantId, quantita: r.quantita, unita: r.unita, quantitaTesto: r.quantitaTesto, provenienze: [{ titolo, testo: formattaQuantita(r) }] }]
      : [],
  );
}

type Esistente = Pick<VoceLista, "id" | "variantId" | "quantita" | "unita" | "quantitaTesto" | "provenienze">;

export interface Unione {
  aggiorna: { id: number; quantita: number | null; provenienze: Provenienza[] }[];
  inserisci: VoceNuova[];
}

/**
 * Somma le voci nuove a quelle in lista: stessa variante e stessa unità si sommano, la stessa quantità
 * a testo si unisce; il resto diventa una riga nuova. Una voce aggiornata torna da comprare.
 */
export function unisciVoci(esistenti: Esistente[], nuove: VoceNuova[]): Unione {
  const aggiornate = new Map<number, { id: number; quantita: number | null; provenienze: Provenienza[] }>();
  const inserisci: VoceNuova[] = [];
  const stessa = (a: Omit<VoceNuova, "provenienze">, b: Omit<VoceNuova, "provenienze">) =>
    a.variantId === b.variantId &&
    (a.quantita !== null && b.quantita !== null ? a.unita === b.unita : a.quantitaTesto !== null && b.quantitaTesto !== null && normalizzaNome(a.quantitaTesto) === normalizzaNome(b.quantitaTesto));

  for (const n of nuove) {
    const inLista = esistenti.find((e) => stessa({ ...e, ...(aggiornate.get(e.id) ?? {}) }, n));
    if (inLista) {
      const attuale = aggiornate.get(inLista.id) ?? { id: inLista.id, quantita: inLista.quantita, provenienze: inLista.provenienze };
      aggiornate.set(inLista.id, {
        id: inLista.id,
        quantita: attuale.quantita !== null && n.quantita !== null ? Math.round((attuale.quantita + n.quantita) * 100) / 100 : attuale.quantita,
        provenienze: [...attuale.provenienze, ...n.provenienze],
      });
      continue;
    }
    const nuova = inserisci.find((x) => stessa(x, n));
    if (nuova) {
      if (nuova.quantita !== null && n.quantita !== null) nuova.quantita = Math.round((nuova.quantita + n.quantita) * 100) / 100;
      nuova.provenienze.push(...n.provenienze);
    } else inserisci.push({ ...n, provenienze: [...n.provenienze] });
  }
  return { aggiorna: [...aggiornate.values()], inserisci };
}

/** Quantità in lista: da 1000 g in su in kg, da 1000 ml in su in litri. */
export function quantitaSpesa(v: Pick<VoceNuova, "quantita" | "unita" | "quantitaTesto">): string {
  if (v.quantita !== null && v.unita === "g" && v.quantita >= 1000) return `${formattaNumero(v.quantita / 1000)} kg`;
  if (v.quantita !== null && v.unita === "ml" && v.quantita >= 1000) return `${formattaNumero(v.quantita / 1000)} l`;
  return formattaQuantita(v);
}

/** Sotto la voce: "Parmigiana", o con più ricette "Carbonara 40 g + Parmigiana 80 g". */
export function testoProvenienze(p: Provenienza[]): string {
  const titoli = [...new Set(p.map((x) => x.titolo))];
  if (titoli.length === 1) return titoli[0];
  return p.map((x) => `${x.titolo} ${x.testo}`.trim()).join(" + ");
}

/** Voci per categoria, nell'ordine dell'elenco; dentro la categoria in ordine di nome. */
export function perCategoria<V extends Pick<VoceLista, "categoria" | "nome">>(voci: V[]): { categoria: string; voci: V[] }[] {
  const ordine = (c: string) => {
    const i = (CATEGORIE as readonly string[]).indexOf(c);
    return i === -1 ? CATEGORIE.length : i;
  };
  const gruppi = new Map<string, V[]>();
  for (const v of voci) gruppi.set(v.categoria, [...(gruppi.get(v.categoria) ?? []), v]);
  return [...gruppi.entries()]
    .sort(([a], [b]) => ordine(a) - ordine(b) || a.localeCompare(b, "it"))
    .map(([categoria, vs]) => ({ categoria, voci: [...vs].sort((a, b) => a.nome.localeCompare(b.nome, "it")) }));
}

/** Testo da inviare: solo ciò che resta da comprare, per categoria. */
export function testoLista(voci: VoceLista[]): string {
  const gruppi = perCategoria(voci.filter((v) => !v.spuntata));
  if (!gruppi.length) return "Lista della spesa: niente da comprare.";
  const righe = gruppi.flatMap((g, i) => [...(i ? [""] : []), g.categoria, ...g.voci.map((v) => `- ${quantitaSpesa(v)} ${v.nome}`)]);
  return ["Lista della spesa", "", ...righe].join("\n");
}
