/**
 * Conversione tra la struttura `Ricetta` (domain/ricetta.ts, usata da revisione e IA)
 * e la forma dell'archivio (tabelle recipe, recipe_ingredient, recipe_step, tag).
 * Nessun accesso al database: il modulo data/ usa queste funzioni prima di scrivere e dopo aver letto.
 */
import { ATTREZZI, type Attrezzo, type Difficolta, type Portata, type Ricetta, type RigaIngrediente, type Unita } from "./ricetta";
import { normalizzaNome } from "./testo";

/** Da dove arriva una ricetta [ARCHITETTURA §3.1]. */
export const ORIGINI = ["manuale", "web", "ia"] as const;
export type Origine = (typeof ORIGINI)[number];

/** Riga ingrediente come si salva: il nome è già risolto in una variante dell'elenco. */
export interface RigaArchivio {
  posizione: number;
  gruppo: string | null;
  variantId: number;
  quantita: number | null;
  unita: Unita | null;
  quantitaTesto: string | null;
  valoreOriginale: string | null;
  nota: string | null;
  facoltativo: boolean;
}

/** Riga ingrediente come si legge: al posto dell'id, il nome della variante. */
export type RigaLetta = Omit<RigaArchivio, "variantId"> & { ingrediente: string };

export interface DatiRicetta {
  titolo: string;
  portata: Portata;
  porzioniRiferimento: number;
  tempoPreparazioneMin: number | null;
  tempoCotturaMin: number | null;
  difficolta: Difficolta | null;
  attrezzatura: Attrezzo[];
  note: string | null;
}

export interface RicettaArchivio extends DatiRicetta {
  ingredienti: RigaArchivio[];
  passaggi: { posizione: number; testo: string }[];
  tag: string[];
}

export interface RicettaLetta extends DatiRicetta {
  ingredienti: RigaLetta[];
  passaggi: { posizione: number; testo: string }[];
  tag: string[];
}

/** Testo ripulito; stringa vuota o solo spazi → null. */
export function testoONull(s: string | null | undefined): string | null {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t === "" ? null : t;
}

/** Forma canonica di un tag: minuscolo, spazi singoli. */
export function normalizzaTag(t: string): string {
  return t.replace(/\s+/g, " ").trim().toLocaleLowerCase("it");
}

/** Tag ripuliti, senza vuoti e senza doppioni (confronto senza accenti), nell'ordine dato. */
export function pulisciTag(tag: string[]): string[] {
  const visti = new Set<string>();
  const out: string[] = [];
  for (const t of tag.map(normalizzaTag)) {
    const chiave = normalizzaNome(t);
    if (t && !visti.has(chiave)) {
      visti.add(chiave);
      out.push(t);
    }
  }
  return out;
}

function pulisciRiga(r: RigaIngrediente): RigaIngrediente {
  const quantitaTesto = testoONull(r.quantitaTesto);
  return {
    gruppo: testoONull(r.gruppo),
    ingrediente: (testoONull(r.ingrediente) ?? "").toLocaleLowerCase("it").replace(/[’‘]/g, "'"),
    quantita: quantitaTesto === null ? r.quantita : null,
    unita: quantitaTesto === null ? r.unita : null,
    quantitaTesto,
    valoreOriginale: testoONull(r.valoreOriginale),
    nota: testoONull(r.nota),
    facoltativo: r.facoltativo,
  };
}

/** Attrezzi senza doppioni, nell'ordine dell'elenco. */
export function ordinaAttrezzi(a: Attrezzo[]): Attrezzo[] {
  return ATTREZZI.filter((x) => a.includes(x));
}

/**
 * Ricetta ripulita prima del controllo delle regole e del salvataggio:
 * spazi superflui, campi vuoti → null, nomi degli ingredienti in minuscolo,
 * quantità a testo che prevale su quella numerica, tag senza doppioni.
 * Il testo dei passaggi mantiene gli a capo interni.
 */
export function pulisciRicetta(r: Ricetta): Ricetta {
  return {
    titolo: testoONull(r.titolo) ?? "",
    portata: r.portata,
    tag: pulisciTag(r.tag),
    porzioni: r.porzioni,
    tempoPreparazioneMin: r.tempoPreparazioneMin,
    tempoCotturaMin: r.tempoCotturaMin,
    difficolta: r.difficolta,
    attrezzatura: ordinaAttrezzi(r.attrezzatura),
    ingredienti: r.ingredienti.map(pulisciRiga),
    passaggi: r.passaggi.map((p) => p.trim()),
    note: (r.note ?? "").trim() || null,
  };
}

/**
 * Converte una ricetta (già ripulita e valida) nella forma dell'archivio.
 * `varianteDi` risolve il nome di un ingrediente nell'id della sua variante;
 * se qualche nome non è nell'elenco restituisce i nomi mancanti, senza doppioni.
 */
export function versoArchivio(
  r: Ricetta,
  varianteDi: (nome: string) => number | undefined,
): { ok: true; ricetta: RicettaArchivio } | { ok: false; mancanti: string[] } {
  const mancanti: string[] = [];
  const ingredienti: RigaArchivio[] = [];
  r.ingredienti.forEach((riga, i) => {
    const variantId = varianteDi(riga.ingrediente);
    if (variantId === undefined) {
      if (!mancanti.includes(riga.ingrediente)) mancanti.push(riga.ingrediente);
      return;
    }
    ingredienti.push({
      posizione: i,
      gruppo: riga.gruppo,
      variantId,
      quantita: riga.quantita,
      unita: riga.unita,
      quantitaTesto: riga.quantitaTesto,
      valoreOriginale: riga.valoreOriginale,
      nota: riga.nota,
      facoltativo: riga.facoltativo,
    });
  });
  if (mancanti.length) return { ok: false, mancanti };
  return {
    ok: true,
    ricetta: {
      titolo: r.titolo,
      portata: r.portata,
      porzioniRiferimento: r.porzioni,
      tempoPreparazioneMin: r.tempoPreparazioneMin,
      tempoCotturaMin: r.tempoCotturaMin,
      difficolta: r.difficolta,
      attrezzatura: r.attrezzatura,
      note: r.note,
      ingredienti,
      passaggi: r.passaggi.map((testo, posizione) => ({ posizione, testo })),
      tag: r.tag,
    },
  };
}

/** Ricostruisce la struttura `Ricetta` da quanto letto dall'archivio, rispettando le posizioni. */
export function daArchivio(r: RicettaLetta): Ricetta {
  const perPosizione = <T extends { posizione: number }>(xs: T[]) => [...xs].sort((a, b) => a.posizione - b.posizione);
  return {
    titolo: r.titolo,
    portata: r.portata,
    tag: [...r.tag].sort((a, b) => a.localeCompare(b, "it")),
    porzioni: r.porzioniRiferimento,
    tempoPreparazioneMin: r.tempoPreparazioneMin,
    tempoCotturaMin: r.tempoCotturaMin,
    difficolta: r.difficolta,
    attrezzatura: r.attrezzatura,
    ingredienti: perPosizione(r.ingredienti).map((x) => ({
      gruppo: x.gruppo,
      ingrediente: x.ingrediente,
      quantita: x.quantita,
      unita: x.unita,
      quantitaTesto: x.quantitaTesto,
      valoreOriginale: x.valoreOriginale,
      nota: x.nota,
      facoltativo: x.facoltativo,
    })),
    passaggi: perPosizione(r.passaggi).map((p) => p.testo),
    note: r.note,
  };
}

/**
 * Indice nome → variante per risolvere gli ingredienti scritti nella revisione [D69, D89]:
 * nomi delle varianti, loro sinonimi, nomi delle famiglie e sinonimi di famiglia
 * (questi ultimi due puntano alla variante generica, con lo stesso nome della famiglia).
 * Confronto con `normalizzaNome`; in caso di conflitto vince il nome di una variante.
 */
export function indiceVarianti(dati: {
  famiglie: { id: number; nome: string }[];
  varianti: { id: number; familyId: number; nome: string }[];
  sinonimi: { testo: string; variantId: number | null; familyId: number | null }[];
}): Map<string, number> {
  const generica = new Map<number, number>();
  const nomeFamiglia = new Map(dati.famiglie.map((f) => [f.id, normalizzaNome(f.nome)]));
  for (const v of dati.varianti) if (nomeFamiglia.get(v.familyId) === normalizzaNome(v.nome)) generica.set(v.familyId, v.id);

  const indice = new Map<string, number>();
  const metti = (nome: string, id: number | undefined) => {
    const k = normalizzaNome(nome);
    if (id !== undefined && k && !indice.has(k)) indice.set(k, id);
  };
  for (const v of dati.varianti) metti(v.nome, v.id);
  for (const s of dati.sinonimi) metti(s.testo, s.variantId ?? generica.get(s.familyId ?? -1));
  for (const f of dati.famiglie) metti(f.nome, generica.get(f.id));
  return indice;
}
