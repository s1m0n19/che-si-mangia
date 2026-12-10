/**
 * Quantità scritte nei passaggi, ricalcolate con le persone (D29, SPEC §11.5). I passaggi sono testo
 * libero: si ricalcola solo una quantità con unità che corrisponde a una riga della ricetta (stesso
 * numero e stessa unità, "30 g di burro"), con gli stessi arrotondamenti della lista. Le altre quantità
 * con unità restano come sono e fanno comparire un avviso. Tempi, temperature e misure non si toccano.
 */
import { formattaNumero, nomeUnita } from "./formato";
import { ricalcola } from "./porzioni";
import type { RigaIngrediente, Unita } from "./ricetta";
import { normalizzaNome } from "./testo";

export type PezzoPassaggio = { testo: string; ricalcolata?: false } | { testo: string; ricalcolata: true; arrotondato: boolean };

export interface PassaggiRicalcolati {
  passaggi: PezzoPassaggio[][];
  /** Quantità con unità non riconosciute: restano per le porzioni della ricetta. */
  altreQuantita: boolean;
}

/** Come si scrivono le unità nel testo, con il fattore verso l'unità della ricetta (g, ml…). */
const UNITA_NEL_TESTO: Record<string, { unita: Unita; fattore: number }> = {
  g: { unita: "g", fattore: 1 },
  gr: { unita: "g", fattore: 1 },
  grammo: { unita: "g", fattore: 1 },
  grammi: { unita: "g", fattore: 1 },
  kg: { unita: "g", fattore: 1000 },
  chilo: { unita: "g", fattore: 1000 },
  chili: { unita: "g", fattore: 1000 },
  ml: { unita: "ml", fattore: 1 },
  cl: { unita: "ml", fattore: 10 },
  dl: { unita: "ml", fattore: 100 },
  l: { unita: "ml", fattore: 1000 },
  litro: { unita: "ml", fattore: 1000 },
  litri: { unita: "ml", fattore: 1000 },
  cucchiaio: { unita: "cucchiaio", fattore: 1 },
  cucchiai: { unita: "cucchiaio", fattore: 1 },
  cucchiaino: { unita: "cucchiaino", fattore: 1 },
  cucchiaini: { unita: "cucchiaino", fattore: 1 },
  spicchio: { unita: "spicchio", fattore: 1 },
  spicchi: { unita: "spicchio", fattore: 1 },
  foglia: { unita: "foglia", fattore: 1 },
  foglie: { unita: "foglia", fattore: 1 },
  fetta: { unita: "fetta", fattore: 1 },
  fette: { unita: "fetta", fattore: 1 },
  rametto: { unita: "rametto", fattore: 1 },
  rametti: { unita: "rametto", fattore: 1 },
  pizzico: { unita: "pizzico", fattore: 1 },
  pizzichi: { unita: "pizzico", fattore: 1 },
};

/** Grammi e millilitri mantengono la parola scritta ("grammi", "kg"); cucchiai e pezzi con nome si accordano col numero. */
const UNITA_CONTATE = new Set<Unita>(["cucchiaio", "cucchiaino", "spicchio", "foglia", "fetta", "rametto", "pizzico"]);

/** Un numero ("30", "1,5", "1.000") seguito facoltativamente da una parola. */
const QUANTITA = /(\d+(?:[.,]\d+)*)(\s*)(\p{L}+)?/gu;

function numero(testo: string): number {
  if (/^\d{1,3}(\.\d{3})+$/.test(testo)) return Number(testo.replaceAll(".", ""));
  return Number(testo.replace(",", "."));
}

/** "uova" e "uovo", "melanzane" e "melanzana": stessa radice. */
function radice(parola: string): string {
  return normalizzaNome(parola).replace(/[aeiou]$/, "");
}

const uguale = (a: number, b: number) => Math.abs(a - b) < 1e-9;

export function passaggiPerPersone(
  passaggi: string[],
  righe: Pick<RigaIngrediente, "ingrediente" | "quantita" | "unita">[],
  porzioniRiferimento: number,
  persone: number,
): PassaggiRicalcolati {
  const conQuantita = righe.filter((r): r is typeof r & { quantita: number; unita: Unita } => r.quantita !== null && r.unita !== null);
  const pezzi = conQuantita.filter((r) => r.unita === "pezzo").map((r) => ({ quantita: r.quantita, radici: normalizzaNome(r.ingrediente).split(" ").filter((p) => p.length >= 3).map(radice) }));
  let altreQuantita = false;

  const elaborati = passaggi.map((testo) => {
    const risultato: PezzoPassaggio[] = [];
    let ultimo = 0;
    for (const m of testo.matchAll(QUANTITA)) {
      const [intero, cifre, spazio, parola = ""] = m;
      const inizio = m.index;
      // Un intervallo ("100-150 g") non si ricalcola: resta e fa comparire l'avviso.
      const intervallo = /\d\s*[-–]\s*$/.test(testo.slice(0, inizio)) || /^\s*[-–]\s*\d/.test(testo.slice(inizio + cifre.length));
      const valore = numero(cifre);
      // Equivalenza tra parentesi dopo una quantità ricalcolata, nella stessa frase: "45 ml di olio (3 cucchiai)".
      const equivalenza = risultato.at(-1)?.ricalcolata === true && ultimo > 0 && /^[^\d.;:()]{0,40}\(\s*$/.test(testo.slice(ultimo, inizio));
      const sostituzione = sostituisci(valore, spazio, parola, equivalenza);
      if (sostituzione === undefined) continue;
      if (sostituzione === null || intervallo) {
        altreQuantita = true;
        continue;
      }
      if (inizio > ultimo) risultato.push({ testo: testo.slice(ultimo, inizio) });
      risultato.push(sostituzione.pezzo);
      if (sostituzione.resto) risultato.push({ testo: sostituzione.resto });
      ultimo = inizio + intero.length;
    }
    if (ultimo < testo.length) risultato.push({ testo: testo.slice(ultimo) });
    return risultato;
  });

  /** undefined: non è una quantità (minuti, °C, cm…); null: quantità non riconosciuta. */
  function sostituisci(valore: number, spazio: string, parola: string, equivalenza: boolean): { pezzo: PezzoPassaggio; resto?: string } | null | undefined {
    const u = UNITA_NEL_TESTO[parola.toLocaleLowerCase("it")];
    if (u) {
      const base = valore * u.fattore;
      if (!equivalenza && !conQuantita.some((r) => r.unita === u.unita && uguale(r.quantita, base))) return null;
      const x = ricalcola(base, u.unita, porzioniRiferimento, persone);
      const nome = UNITA_CONTATE.has(u.unita) ? nomeUnita(u.unita, x.quantita) : parola;
      return { pezzo: { testo: `${formattaNumero(x.quantita / u.fattore)}${spazio}${nome}`, ricalcolata: true, arrotondato: x.arrotondato } };
    }
    // Pezzi: "le 3 uova" se la ricetta ha 3 uova. Con 1 il nome andrebbe accordato: si lascia com'è.
    if (!parola || !spazio) return undefined;
    const r = radice(parola);
    const simili = pezzi.filter((p) => p.radici.includes(r));
    if (!simili.length) return undefined;
    if (!simili.some((p) => uguale(p.quantita, valore))) return null;
    const x = ricalcola(valore, "pezzo", porzioniRiferimento, persone);
    if (valore <= 1 || x.quantita <= 1) return x.quantita === valore ? undefined : null;
    return { pezzo: { testo: formattaNumero(x.quantita), ricalcolata: true, arrotondato: x.arrotondato }, resto: `${spazio}${parola}` };
  }

  return { passaggi: elaborati, altreQuantita };
}
