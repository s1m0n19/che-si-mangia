/**
 * Ingredienti scritti o dettati a parole (SPEC §16 Evoluzione, D7): "ho due zucchine, uova e un po'
 * di ricotta" → zucchina, uovo, ricotta. Riconoscimento sul dispositivo con i nomi dell'elenco e i
 * sinonimi, tollerando singolare e plurale; ciò che resta si può chiedere all'IA. Logica pura, con test.
 */
import type { VoceIngrediente } from "./suggerimenti";
import { normalizzaNome } from "./testo";

export interface Riconosciuto {
  id: number;
  nome: string;
  /** Le parole del testo da cui viene. */
  testo: string;
}

export interface EsitoTestoLibero {
  trovati: Riconosciuto[];
  /** Pezzi di testo che non corrispondono a niente nell'elenco (da chiedere all'IA o scegliere a mano). */
  resti: string[];
}

/** Parole che non sono ingredienti: quantità, articoli, verbi da frase parlata. */
const DI_CONTORNO = new Set(
  (
    "ho abbiamo hai c'e ci sono c e sono avanza avanzano avanzato avanzata avanzati avanzate rimasto rimasta rimasti rimaste " +
    "un uno una un' dei degli delle del della dello dell' di d' da del al allo alla ai agli alle il lo la i gli le l' " +
    "po' po poco pochi poche qualche alcuni alcune mezzo mezza mezzi mezze tanto tanta tanti tante molto molta " +
    "due tre quattro cinque sei sette otto nove dieci dozzina paio pezzo pezzi pezzetto fetta fette spicchio spicchi " +
    "g gr grammi grammo kg chilo chili etto etti litro litri l ml cl confezione confezioni barattolo barattoli busta buste vasetto scatola scatoletta " +
    "fresco fresca freschi fresche anche poi ancora piu circa forse e ed o oppure pure qui casa frigo frigorifero dispensa nel nella in"
  ).split(" "),
);

/** Parola di contorno, o un'elisione ("c'", "l'", "dell'"). */
const diContorno = (x: string) => DI_CONTORNO.has(x) || x.endsWith("'");

/** Separatori tra un ingrediente e l'altro. */
const SEPARATORI = /[,;:.\n/]+|\s+(?:e|ed|poi|piu|oppure|o|con)\s+/;

/** "zucchine" e "zucchina", "uova" e "uovo": stessa radice (ultima vocale tolta). */
function radice(parola: string): string {
  return parola.length > 3 ? parola.replace(/[aeiou]$/, "") : parola;
}

const chiave = (parole: string[]) => parole.map(radice).join(" ");

/** Parole di un testo normalizzato, senza numeri e senza le parole di contorno all'inizio e alla fine. */
function parole(testo: string): string[] {
  const p = normalizzaNome(testo)
    .replace(/['’]/g, "' ")
    .split(/\s+/)
    .filter((x) => x && !/^\d+([.,]\d+)?$/.test(x));
  return p;
}

/** Indice radici → voce (nomi e sinonimi); a parità vince la voce più usata. */
export function indiceTestoLibero(voci: VoceIngrediente[]): Map<string, VoceIngrediente> {
  const indice = new Map<string, VoceIngrediente>();
  const metti = (testo: string, v: VoceIngrediente) => {
    const k = chiave(parole(testo));
    const gia = indice.get(k);
    if (k && (!gia || gia.usi < v.usi)) indice.set(k, v);
  };
  for (const v of voci) {
    metti(v.nome, v);
    for (const s of v.sinonimi) metti(s, v);
  }
  return indice;
}

/** Lunghezza massima (in parole) dei nomi cercati. */
const MASSIME_PAROLE = 5;

export function riconosciTestoLibero(testo: string, indice: Map<string, VoceIngrediente>): EsitoTestoLibero {
  const trovati: Riconosciuto[] = [];
  const resti: string[] = [];
  for (const pezzo of normalizzaNome(testo).split(SEPARATORI)) {
    const p = parole(pezzo);
    let i = 0;
    let resto: string[] = [];
    const chiudiResto = () => {
      const utili = resto.filter((x) => !diContorno(x));
      if (utili.length) resti.push(utili.join(" "));
      resto = [];
    };
    while (i < p.length) {
      let preso = 0;
      // Prima i nomi più lunghi ("olio extravergine di oliva" prima di "olio").
      for (let n = Math.min(MASSIME_PAROLE, p.length - i); n >= 1 && !preso; n--) {
        const v = indice.get(chiave(p.slice(i, i + n)));
        if (v && !(n === 1 && diContorno(p[i]))) {
          chiudiResto();
          if (!trovati.some((t) => t.id === v.id)) trovati.push({ id: v.id, nome: v.nome, testo: p.slice(i, i + n).join(" ") });
          preso = n;
        }
      }
      if (preso) i += preso;
      else resto.push(p[i++]);
    }
    chiudiResto();
  }
  return { trovati, resti: [...new Set(resti)] };
}
