/**
 * Modello della schermata di revisione (SPEC §6.2, RF-13): lo stato del modulo, pensato per
 * l'inserimento (numeri come testo, righe con chiave stabile, ingredienti divisi in gruppi),
 * e la conversione da e verso la struttura `Ricetta`. Logica pura: la usa il componente React.
 */
import type { Attrezzo, Difficolta, Portata, Ricetta, RigaIngrediente, Unita } from "./ricetta";
import { normalizzaNome } from "./testo";

export interface RigaModulo {
  chiave: string;
  ingrediente: string;
  /** Quantità come scritta, con la virgola o il punto. */
  quantita: string;
  unita: Unita;
  /** true = quantità a parole ("q.b.", "un pizzico abbondante"). */
  aParole: boolean;
  quantitaTesto: string;
  valoreOriginale: string | null;
  nota: string;
  facoltativo: boolean;
}

export interface GruppoModulo {
  chiave: string;
  nome: string;
  righe: RigaModulo[];
}

export interface PassaggioModulo {
  chiave: string;
  testo: string;
}

export interface ModuloRicetta {
  titolo: string;
  portata: Portata | null;
  porzioni: number;
  tempoPreparazione: string;
  tempoCottura: string;
  difficolta: Difficolta | null;
  attrezzatura: Attrezzo[];
  /** false = un solo gruppo senza nome; true = gruppi con nome [D83]. */
  divisoInGruppi: boolean;
  gruppi: GruppoModulo[];
  passaggi: PassaggioModulo[];
  tag: string[];
  note: string;
}

let contatore = 0;
/** Chiave unica per le righe del modulo (serve a React per tenere lo stato delle righe). */
export const nuovaChiave = () => `k${++contatore}`;

export const rigaVuota = (): RigaModulo => ({
  chiave: nuovaChiave(),
  ingrediente: "",
  quantita: "",
  unita: "g",
  aParole: false,
  quantitaTesto: "",
  valoreOriginale: null,
  nota: "",
  facoltativo: false,
});

export const passaggioVuoto = (): PassaggioModulo => ({ chiave: nuovaChiave(), testo: "" });

export function moduloVuoto(): ModuloRicetta {
  return {
    titolo: "",
    portata: null,
    porzioni: 4,
    tempoPreparazione: "",
    tempoCottura: "",
    difficolta: null,
    attrezzatura: [],
    divisoInGruppi: false,
    gruppi: [{ chiave: nuovaChiave(), nome: "", righe: [rigaVuota()] }],
    passaggi: [passaggioVuoto()],
    tag: [],
    note: "",
  };
}

/** "1,5" → 1.5; testo vuoto o non numerico → null. */
export function leggiNumero(s: string): number | null {
  const t = s.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return null;
  return Number(t);
}

/** Minuti interi; vuoto → null; non validi → NaN (lo segnalano le regole). */
function leggiMinuti(s: string): number | null {
  if (s.trim() === "") return null;
  const n = leggiNumero(s);
  return n === null || !Number.isInteger(n) ? Number.NaN : n;
}

/** Numero come lo scrive una persona: 1.5 → "1,5". */
export function scriviNumero(n: number): string {
  return String(n).replace(".", ",");
}

function rigaDa(r: RigaIngrediente): RigaModulo {
  return {
    chiave: nuovaChiave(),
    ingrediente: r.ingrediente,
    quantita: r.quantita === null ? "" : scriviNumero(r.quantita),
    unita: r.unita ?? "g",
    aParole: r.quantitaTesto !== null,
    quantitaTesto: r.quantitaTesto ?? "",
    valoreOriginale: r.valoreOriginale,
    nota: r.nota ?? "",
    facoltativo: r.facoltativo,
  };
}

/** Modulo precompilato da una ricetta (modifica, o in futuro risposta dell'IA). Gruppi consecutivi con lo stesso nome si uniscono. */
export function moduloDa(r: Ricetta): ModuloRicetta {
  const divisoInGruppi = r.ingredienti.some((x) => (x.gruppo ?? "").trim() !== "");
  const gruppi: GruppoModulo[] = [];
  for (const x of r.ingredienti) {
    const nome = divisoInGruppi ? (x.gruppo ?? "").trim() : "";
    const ultimo = gruppi.at(-1);
    if (ultimo && ultimo.nome === nome) ultimo.righe.push(rigaDa(x));
    else gruppi.push({ chiave: nuovaChiave(), nome, righe: [rigaDa(x)] });
  }
  if (!gruppi.length) gruppi.push({ chiave: nuovaChiave(), nome: "", righe: [rigaVuota()] });
  return {
    titolo: r.titolo,
    portata: r.portata,
    porzioni: r.porzioni,
    tempoPreparazione: r.tempoPreparazioneMin === null ? "" : String(r.tempoPreparazioneMin),
    tempoCottura: r.tempoCotturaMin === null ? "" : String(r.tempoCotturaMin),
    difficolta: r.difficolta ?? null,
    attrezzatura: r.attrezzatura ?? [],
    divisoInGruppi,
    gruppi,
    passaggi: (r.passaggi.length ? r.passaggi : [""]).map((testo) => ({ chiave: nuovaChiave(), testo })),
    tag: r.tag,
    note: r.note ?? "",
  };
}

/** Una riga è "vuota" se non ci si è scritto nulla: si scarta al salvataggio. */
export function rigaInutilizzata(r: RigaModulo): boolean {
  return !r.ingrediente.trim() && !r.quantita.trim() && !r.quantitaTesto.trim() && !r.nota.trim();
}

/**
 * Ricetta dal modulo, da controllare con `problemiRicetta` e salvare.
 * Restituisce null se manca la portata (va scelta; lo schema non ammette null).
 * Righe e passaggi lasciati vuoti si scartano.
 */
export function ricettaDa(m: ModuloRicetta): Ricetta | null {
  if (m.portata === null) return null;
  const ingredienti: RigaIngrediente[] = m.gruppi.flatMap((g) =>
    g.righe
      .filter((r) => !rigaInutilizzata(r))
      .map((r) => ({
        gruppo: m.divisoInGruppi ? g.nome : null,
        ingrediente: r.ingrediente,
        quantita: r.aParole ? null : leggiNumero(r.quantita),
        unita: r.aParole ? null : r.unita,
        quantitaTesto: r.aParole ? r.quantitaTesto : null,
        valoreOriginale: r.valoreOriginale,
        nota: r.nota,
        facoltativo: r.facoltativo,
      })),
  );
  return {
    titolo: m.titolo,
    portata: m.portata,
    tag: m.tag,
    porzioni: m.porzioni,
    tempoPreparazioneMin: leggiMinuti(m.tempoPreparazione),
    tempoCotturaMin: leggiMinuti(m.tempoCottura),
    difficolta: m.difficolta,
    attrezzatura: m.attrezzatura,
    ingredienti,
    passaggi: m.passaggi.map((p) => p.testo).filter((t) => t.trim() !== ""),
    note: m.note,
  };
}

/** Problemi propri del modulo, prima delle regole della ricetta. */
export function problemiModulo(m: ModuloRicetta): string[] {
  const p: string[] = [];
  if (m.portata === null) p.push("scegli la portata");
  if (m.divisoInGruppi && m.gruppi.some((g) => !g.nome.trim())) p.push("dai un nome a ogni gruppo di ingredienti");
  return p;
}

/** Sposta l'elemento da `da` ad `a` (indici), restituendo un nuovo array. */
export function sposta<T>(xs: T[], da: number, a: number): T[] {
  if (da === a || da < 0 || a < 0 || da >= xs.length || a >= xs.length) return xs;
  const out = [...xs];
  const [x] = out.splice(da, 1);
  out.splice(a, 0, x);
  return out;
}

/**
 * Famiglia più probabile per un ingrediente nuovo: quella il cui nome compare nel nome
 * dell'ingrediente come parola intera, preferendo la più lunga ("zucchina trombetta" → "zucchina").
 */
export function famigliaProbabile<F extends { nome: string }>(nome: string, famiglie: F[]): F | null {
  const n = ` ${normalizzaNome(nome)} `;
  let migliore: F | null = null;
  for (const f of famiglie) {
    const nf = normalizzaNome(f.nome);
    if (nf && n.includes(` ${nf} `) && (!migliore || nf.length > normalizzaNome(migliore.nome).length)) migliore = f;
  }
  return migliore;
}
