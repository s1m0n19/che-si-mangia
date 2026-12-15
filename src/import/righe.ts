/**
 * Conversione semplice, senza IA, delle righe di una pagina (D94): si usa solo quando l'IA non è
 * disponibile. Riconosce i casi comuni ("200 g di farina 00, setacciata", "2 uova", "sale q.b.");
 * il resto arriva in revisione come quantità "da controllare". Logica pura, con test.
 */
import type { Ricetta, RigaIngrediente, Unita } from "@/domain/ricetta";
import type { RicettaDaPagina } from "./pagina";

const UNITA: [RegExp, Unita, number][] = [
  [/^(kg|chili|chilo|chilogrammi?)$/, "g", 1000],
  [/^(g|gr|grammi?)$/, "g", 1],
  [/^(l|lt|litri|litro)$/, "ml", 1000],
  [/^(dl|decilitri?)$/, "ml", 100],
  [/^(cl|centilitri?)$/, "ml", 10],
  [/^(ml|millilitri?)$/, "ml", 1],
  [/^(cucchiai|cucchiaio)$/, "cucchiaio", 1],
  [/^(cucchiaini|cucchiaino)$/, "cucchiaino", 1],
  [/^(spicchi|spicchio)$/, "spicchio", 1],
  [/^(foglie|foglia)$/, "foglia", 1],
  [/^(fette|fetta)$/, "fetta", 1],
  [/^(rametti|rametto)$/, "rametto", 1],
  [/^(pizzichi|pizzico)$/, "pizzico", 1],
  [/^(pezzi|pezzo)$/, "pezzo", 1],
];

const FRAZIONI: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };

function numero(s: string): number | null {
  if (s in FRAZIONI) return FRAZIONI[s];
  const f = s.match(/^(\d+)\/(\d+)$/);
  if (f) return Number(f[2]) > 0 ? Number(f[1]) / Number(f[2]) : null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

const vuota = (): RigaIngrediente => ({ gruppo: null, ingrediente: "", quantita: null, unita: null, quantitaTesto: null, valoreOriginale: null, nota: null, facoltativo: false });

function nomeENota(s: string): { ingrediente: string; nota: string | null } {
  const [nome, ...resto] = s.replace(/^(di|d')\s*/i, "").split(/,|\(/);
  const nota = resto.join(",").replace(/\)\s*$/, "").trim();
  return { ingrediente: nome.trim().toLocaleLowerCase("it"), nota: nota || null };
}

/** Una riga di testo → riga ingrediente strutturata, nel modo più prudente possibile. */
export function rigaDaTesto(testo: string): RigaIngrediente {
  const t = testo.replace(/\s+/g, " ").trim();
  const facoltativo = /\b(facoltativ[oaie]|a piacere|se piace)\b/i.test(t);
  const pulita = t.replace(/\s*\((facoltativ[oaie])\)/i, "");

  const qb = pulita.match(/^(.*?)[\s,]*\b(q\.?\s?b\.?|quanto basta)\b\.?(.*)$/i);
  if (qb && !/^\s*[\d½¼¾⅓⅔]/.test(pulita)) return { ...vuota(), ...nomeENota(`${qb[1]} ${qb[3]}`.trim()), quantitaTesto: "q.b.", facoltativo };

  const m = pulita.match(/^(\d+(?:[.,]\d+)?|\d+\/\d+|[½¼¾⅓⅔])\s*([a-zàèéìòù.]+)?\s+(.*)$/i);
  if (m) {
    const n = numero(m[1]);
    const parolaUnita = (m[2] ?? "").replace(/\.$/, "").toLocaleLowerCase("it");
    const u = UNITA.find(([re]) => re.test(parolaUnita));
    if (n !== null && u) return { ...vuota(), ...nomeENota(m[3]), quantita: Math.round(n * u[2] * 100) / 100, unita: u[1], facoltativo };
    if (n !== null) return { ...vuota(), ...nomeENota(`${m[2] ?? ""} ${m[3]}`.trim()), quantita: n, unita: "pezzo", facoltativo };
  }
  // Quantità in fondo, come in molti siti: "Spaghetti 320 g", "Tuorli (di uova medie) 6".
  const fine = pulita.match(/^(.*?)\s+(\d+(?:[.,]\d+)?|\d+\/\d+|[½¼¾⅓⅔])\s*([a-zàèéìòù.]+)?$/i);
  if (fine) {
    const n = numero(fine[2]);
    const parolaUnita = (fine[3] ?? "").replace(/\.$/, "").toLocaleLowerCase("it");
    const u = UNITA.find(([re]) => re.test(parolaUnita));
    if (n !== null && (u || !fine[3])) {
      const base = { ...vuota(), ...nomeENota(fine[1]), facoltativo };
      return u ? { ...base, quantita: Math.round(n * u[2] * 100) / 100, unita: u[1] } : { ...base, quantita: n, unita: "pezzo" };
    }
  }
  return { ...vuota(), ingrediente: pulita.toLocaleLowerCase("it"), quantitaTesto: "da controllare", facoltativo };
}

/** Ricetta precompilata senza IA dai dati della pagina, da correggere in revisione. */
export function ricettaSenzaIA(d: RicettaDaPagina): Ricetta {
  const porzioni = Number(d.porzioni?.match(/\d+/)?.[0] ?? 0);
  return {
    titolo: d.titolo,
    portata: "piatto unico",
    tag: [],
    porzioni: porzioni >= 1 && porzioni <= 99 ? porzioni : 4,
    tempoPreparazioneMin: d.preparazioneMin,
    tempoCotturaMin: d.cotturaMin ?? (d.preparazioneMin === null ? d.totaleMin : null),
    difficolta: null,
    attrezzatura: [],
    ingredienti: d.ingredienti.map(rigaDaTesto),
    passaggi: d.passaggi.length ? d.passaggi : [""],
    note: d.note,
  };
}
