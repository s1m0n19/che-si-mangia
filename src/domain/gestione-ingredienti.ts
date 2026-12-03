/**
 * Regole della gestione degli ingredienti (fase 2, SPEC §8.3, RF-62): modifiche a famiglie,
 * varianti e sinonimi, spostamento, unione ed eliminazione. Logica pura su una fotografia
 * dell'elenco con la stessa forma delle tabelle; le scritture stanno in data/.
 *
 * Principi [D34, D69, D89]:
 * - nessun nome si ripete tra famiglie, varianti e sinonimi (confronto con `normalizzaNome`),
 *   tranne famiglia e variante generica, che hanno lo stesso nome e restano allineate;
 * - le proprietà della variante valgono null = "come la famiglia";
 * - carne/pesce e lattosio implicano l'origine animale.
 */
import { CATEGORIE, PROPRIETA, type Proprieta } from "./ingredienti";
import { normalizzaNome } from "./testo";

export type Proprieta4 = Record<Proprieta, boolean>;
export type ProprietaVariante = Record<Proprieta, boolean | null>;

export interface FamigliaDati extends Proprieta4 {
  id: number;
  nome: string;
  categoria: string;
}

export interface VarianteDati extends ProprietaVariante {
  id: number;
  familyId: number;
  nome: string;
  /** Ricette che la usano. */
  usi: number;
}

export interface SinonimoDati {
  id: number;
  testo: string;
  variantId: number | null;
  familyId: number | null;
}

export interface DatiElenco {
  famiglie: FamigliaDati[];
  varianti: VarianteDati[];
  sinonimi: SinonimoDati[];
}

export const NOMI_PROPRIETA: Record<Proprieta, string> = {
  glutine: "glutine",
  lattosio: "lattosio",
  carnePesce: "carne o pesce",
  origineAnimale: "origine animale",
};

/** Nome come si salva: minuscolo, spazi singoli. */
export const nomePulito = (s: string) => s.replace(/\s+/g, " ").trim().toLocaleLowerCase("it").replace(/[’‘]/g, "'");

export function eGenerica(v: Pick<VarianteDati, "nome" | "familyId">, famiglie: FamigliaDati[]): boolean {
  const f = famiglie.find((x) => x.id === v.familyId);
  return !!f && normalizzaNome(f.nome) === normalizzaNome(v.nome);
}

export function proprietaEffettive(f: Proprieta4, v: ProprietaVariante): Proprieta4 {
  const out = {} as Proprieta4;
  for (const p of PROPRIETA) out[p] = v[p] ?? f[p];
  return out;
}

/** Valori esplicitati uguali a quelli della famiglia → null ("come la famiglia"). */
export function proprietaCanoniche(f: Proprieta4, v: ProprietaVariante): ProprietaVariante {
  const out = {} as ProprietaVariante;
  for (const p of PROPRIETA) out[p] = v[p] === f[p] ? null : v[p];
  return out;
}

function problemiCoerenza(p: Proprieta4, chi: string): string[] {
  const out: string[] = [];
  if (p.carnePesce && !p.origineAnimale) out.push(`${chi}: carne o pesce, ma non di origine animale`);
  if (p.lattosio && !p.origineAnimale) out.push(`${chi}: contiene lattosio, ma non è di origine animale`);
  return out;
}

type Proprietario = { tipo: "famiglia"; id: number } | { tipo: "variante"; id: number } | { tipo: "sinonimo"; id: number };

/** Chi usa già ciascun nome normalizzato. */
function nomiOccupati(d: DatiElenco): Map<string, Proprietario[]> {
  const m = new Map<string, Proprietario[]>();
  const metti = (nome: string, p: Proprietario) => {
    const k = normalizzaNome(nome);
    m.set(k, [...(m.get(k) ?? []), p]);
  };
  for (const f of d.famiglie) metti(f.nome, { tipo: "famiglia", id: f.id });
  for (const v of d.varianti) metti(v.nome, { tipo: "variante", id: v.id });
  for (const s of d.sinonimi) metti(s.testo, { tipo: "sinonimo", id: s.id });
  return m;
}

function descrivi(p: Proprietario, d: DatiElenco): string {
  if (p.tipo === "famiglia") return `la famiglia «${d.famiglie.find((x) => x.id === p.id)?.nome}»`;
  if (p.tipo === "variante") return `l'ingrediente «${d.varianti.find((x) => x.id === p.id)?.nome}»`;
  const s = d.sinonimi.find((x) => x.id === p.id);
  const di = s?.variantId != null ? d.varianti.find((x) => x.id === s.variantId)?.nome : d.famiglie.find((x) => x.id === s?.familyId)?.nome;
  return `un sinonimo di «${di}»`;
}

/** Problema se `nome` è già usato da qualcuno che non è tra gli `ammessi`. */
function conflitto(nome: string, d: DatiElenco, ammessi: (p: Proprietario) => boolean): string | null {
  const altri = (nomiOccupati(d).get(normalizzaNome(nome)) ?? []).filter((p) => !ammessi(p));
  return altri.length ? `«${nomePulito(nome)}» è già ${descrivi(altri[0], d)}` : null;
}

// --- Famiglie ---

export interface ModificaFamiglia extends Proprieta4 {
  /** null per una famiglia nuova. */
  id: number | null;
  nome: string;
  categoria: string;
}

export function problemiFamiglia(m: ModificaFamiglia, d: DatiElenco): string[] {
  const p: string[] = [];
  if (!normalizzaNome(m.nome)) p.push("nome mancante");
  else {
    // La famiglia può avere lo stesso nome di sé stessa e della propria variante generica.
    const generica = m.id === null ? undefined : d.varianti.find((v) => v.familyId === m.id && eGenerica(v, d.famiglie));
    const c = conflitto(m.nome, d, (x) => (x.tipo === "famiglia" && x.id === m.id) || (x.tipo === "variante" && x.id === generica?.id));
    if (c) p.push(c);
  }
  if (!(CATEGORIE as readonly string[]).includes(m.categoria)) p.push("categoria non valida");
  p.push(...problemiCoerenza(m, "famiglia"));
  // Le varianti che ereditano devono restare coerenti anche con i nuovi valori.
  if (m.id !== null)
    for (const v of d.varianti.filter((x) => x.familyId === m.id))
      p.push(...problemiCoerenza(proprietaEffettive(m, v), `«${v.nome}», con le nuove proprietà della famiglia`));
  return p;
}

/** Varianti che cambiano davvero perché ereditano una proprietà modificata della famiglia. */
export function variantiCheEreditano(
  famigliaId: number,
  prima: Proprieta4,
  dopo: Proprieta4,
  d: DatiElenco,
): { proprieta: Proprieta; varianti: string[] }[] {
  return PROPRIETA.filter((p) => prima[p] !== dopo[p])
    .map((p) => ({ proprieta: p, varianti: d.varianti.filter((v) => v.familyId === famigliaId && v[p] === null).map((v) => v.nome) }))
    .filter((x) => x.varianti.length > 0);
}

// --- Varianti e sinonimi ---

export interface ModificaVariante extends ProprietaVariante {
  /** null per una variante nuova. */
  id: number | null;
  familyId: number;
  nome: string;
  sinonimi: string[];
}

export function problemiVariante(m: ModificaVariante, d: DatiElenco): string[] {
  const p: string[] = [];
  const f = d.famiglie.find((x) => x.id === m.familyId);
  if (!f) return ["la famiglia non esiste"];
  const attuale = m.id === null ? undefined : d.varianti.find((v) => v.id === m.id);
  const generica = attuale ? eGenerica(attuale, d.famiglie) : false;

  if (!normalizzaNome(m.nome)) p.push("nome mancante");
  else if (generica && normalizzaNome(m.nome) !== normalizzaNome(f.nome))
    p.push("la variante generica ha sempre il nome della famiglia: per cambiarlo rinomina la famiglia");
  else {
    const c = conflitto(m.nome, d, (x) => (x.tipo === "variante" && x.id === m.id) || (generica && x.tipo === "famiglia" && x.id === f.id));
    if (c) p.push(c);
  }
  p.push(...problemiCoerenza(proprietaEffettive(f, m), "ingrediente"));

  const propri = new Set(m.id === null ? [] : d.sinonimi.filter((s) => s.variantId === m.id).map((s) => s.id));
  const visti = new Set([normalizzaNome(m.nome)]);
  for (const s of m.sinonimi) {
    const n = normalizzaNome(s);
    if (!n) continue;
    if (visti.has(n)) {
      p.push(`sinonimo ripetuto o uguale al nome: «${nomePulito(s)}»`);
      continue;
    }
    visti.add(n);
    const c = conflitto(s, d, (x) => (x.tipo === "sinonimo" && propri.has(x.id)) || (x.tipo === "variante" && x.id === m.id));
    if (c) p.push(c);
  }
  return p;
}

/** Sinonimi ripuliti: senza vuoti né doppioni, diversi dal nome. */
export function sinonimiPuliti(nome: string, sinonimi: string[]): string[] {
  const visti = new Set([normalizzaNome(nome)]);
  const out: string[] = [];
  for (const s of sinonimi) {
    const n = normalizzaNome(s);
    if (n && !visti.has(n)) {
      visti.add(n);
      out.push(nomePulito(s));
    }
  }
  return out;
}

// --- Spostamento, unione, eliminazione ---

/** Sposta una variante in un'altra famiglia: le proprietà esplicite restano, quelle uguali alla nuova famiglia tornano "come la famiglia". */
export function spostamento(variantId: number, versoFamigliaId: number, d: DatiElenco): { ok: true; proprieta: ProprietaVariante } | { ok: false; problemi: string[] } {
  const v = d.varianti.find((x) => x.id === variantId);
  const verso = d.famiglie.find((x) => x.id === versoFamigliaId);
  if (!v || !verso) return { ok: false, problemi: ["ingrediente o famiglia non trovati"] };
  if (eGenerica(v, d.famiglie)) return { ok: false, problemi: ["la variante generica non si sposta: resta con la sua famiglia"] };
  if (v.familyId === verso.id) return { ok: false, problemi: ["è già in questa famiglia"] };
  const c = conflitto(v.nome, d, (x) => x.tipo === "variante" && x.id === v.id);
  if (c) return { ok: false, problemi: [c] };
  const proprieta = proprietaCanoniche(verso, v);
  const problemi = problemiCoerenza(proprietaEffettive(verso, proprieta), `«${v.nome}» nella nuova famiglia`);
  return problemi.length ? { ok: false, problemi } : { ok: true, proprieta };
}

export interface EffettiUnione {
  /** Ricette che passano all'ingrediente che resta. */
  ricette: number;
  /** Testi che diventano sinonimi dell'ingrediente che resta (il nome e i sinonimi del doppione). */
  nuoviSinonimi: string[];
}

/** Unione del doppione `daId` in `inId`: tutto ciò che puntava al doppione passa all'altro. */
export function unione(daId: number, inId: number, d: DatiElenco): { ok: true; effetti: EffettiUnione } | { ok: false; problemi: string[] } {
  const da = d.varianti.find((x) => x.id === daId);
  const verso = d.varianti.find((x) => x.id === inId);
  if (!da || !verso) return { ok: false, problemi: ["ingrediente non trovato"] };
  if (da.id === verso.id) return { ok: false, problemi: ["scegli un ingrediente diverso"] };
  if (eGenerica(da, d.famiglie)) return { ok: false, problemi: ["la variante generica non si unisce ad altro: resta con la sua famiglia"] };
  const giaDiVerso = new Set([verso.nome, ...d.sinonimi.filter((s) => s.variantId === verso.id).map((s) => s.testo)].map(normalizzaNome));
  const nuoviSinonimi = [da.nome, ...d.sinonimi.filter((s) => s.variantId === da.id).map((s) => s.testo)].filter((t) => !giaDiVerso.has(normalizzaNome(t)));
  return { ok: true, effetti: { ricette: da.usi, nuoviSinonimi } };
}

export function problemiEliminazioneVariante(variantId: number, d: DatiElenco): string[] {
  const v = d.varianti.find((x) => x.id === variantId);
  if (!v) return ["ingrediente non trovato"];
  if (eGenerica(v, d.famiglie)) return ["la variante generica si elimina insieme alla famiglia"];
  if (v.usi > 0) return [`è usato in ${v.usi === 1 ? "una ricetta" : `${v.usi} ricette`}: per toglierlo, uniscilo a un altro ingrediente`];
  return [];
}

export function problemiEliminazioneFamiglia(famigliaId: number, d: DatiElenco): string[] {
  const usate = d.varianti.filter((v) => v.familyId === famigliaId && v.usi > 0);
  if (!d.famiglie.some((f) => f.id === famigliaId)) return ["famiglia non trovata"];
  return usate.length
    ? [`${usate.length === 1 ? "una sua variante è usata" : `${usate.length} sue varianti sono usate`} in ricette (${usate.map((v) => v.nome).join(", ")})`]
    : [];
}

// --- Vista dell'elenco (pagina Ingredienti) ---

export interface VarianteVista {
  id: number;
  nome: string;
  generica: boolean;
  usi: number;
}

export interface FamigliaVista {
  id: number;
  nome: string;
  usi: number;
  /** La generica per prima, poi in ordine alfabetico. */
  varianti: VarianteVista[];
}

export interface CategoriaVista {
  categoria: string;
  famiglie: FamigliaVista[];
}

/** Elenco per categoria (nell'ordine delle 16 categorie), famiglie in ordine alfabetico. */
export function vistaElenco(d: DatiElenco, usiFamiglia: Record<number, number>): CategoriaVista[] {
  const perNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "it");
  return CATEGORIE.map((categoria) => ({
    categoria,
    famiglie: d.famiglie
      .filter((f) => f.categoria === categoria)
      .sort(perNome)
      .map((f) => ({
        id: f.id,
        nome: f.nome,
        usi: usiFamiglia[f.id] ?? 0,
        varianti: d.varianti
          .filter((v) => v.familyId === f.id)
          .map((v) => ({ id: v.id, nome: v.nome, generica: eGenerica(v, d.famiglie), usi: v.usi }))
          .sort((a, b) => Number(b.generica) - Number(a.generica) || perNome(a, b)),
      })),
  })).filter((c) => c.famiglie.length > 0);
}

/** Voci per la ricerca (stessa forma dell'autocompletamento della revisione). */
export function vociRicerca(d: DatiElenco) {
  const famiglia = new Map(d.famiglie.map((f) => [f.id, f]));
  return d.varianti.map((v) => ({
    id: v.id,
    nome: v.nome,
    famiglia: famiglia.get(v.familyId)?.nome ?? "",
    categoria: famiglia.get(v.familyId)?.categoria ?? "",
    usi: v.usi,
    sinonimi: d.sinonimi.filter((s) => s.variantId === v.id).map((s) => s.testo),
  }));
}
