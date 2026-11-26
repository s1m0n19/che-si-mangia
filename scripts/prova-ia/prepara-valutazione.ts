// Prepara il file risposte.json per la pagina di valutazione alla cieca (fase-0b §7).
// Contiene SOLO le risposte etichettate X/Y: niente nomi di modelli, costi o tempi.
// Uso: npx tsx scripts/prova-ia/prepara-valutazione.ts <file di uscita>
import { readFileSync, writeFileSync } from "node:fs";
import { CLASSICI, IDEE, VARIANTI } from "./materiale/generazione";

const CARTELLA = "scripts/prova-ia/risultati";
const uscita = process.argv[2];
if (!uscita) throw new Error("Indica il file di uscita");

type Lato = "X" | "Y";
const mappa: Record<string, Record<Lato, string>> = JSON.parse(readFileSync(`${CARTELLA}/mappatura-xy.json`, "utf8"));
const leggi = (fornitore: string, id: string) => {
  try {
    return JSON.parse(readFileSync(`${CARTELLA}/${fornitore}-${id}.json`, "utf8"));
  } catch {
    return null;
  }
};
const errore = (e: { errore?: { messaggio: string } } | null) => ({ errore: e?.errore?.messaggio ?? "mancante" });

function filtriTesto(f: (typeof CLASSICI)[number]["filtri"]) {
  return [
    f.ingredienti.length ? `Ingredienti: ${f.ingredienti.join(", ")}` : null,
    `${f.persone} persone`,
    f.restrizioni.length ? `restrizioni: ${f.restrizioni.join(", ")}` : null,
    f.esclusioni.length ? `senza: ${f.esclusioni.join(", ")}` : null,
    f.tempoMaxMin ? `al massimo ${f.tempoMaxMin} minuti` : null,
    f.portata ? `portata: ${f.portata}` : null,
    f.richiestaLibera,
  ].filter(Boolean).join(" · ");
}

const prove: Record<string, unknown>[] = [];
const lati = (id: string, costruisci: (fornitore: string) => unknown) =>
  Object.fromEntries((["X", "Y"] as Lato[]).map((l) => [l, costruisci(mappa[id][l])]));

for (const c of CLASSICI) {
  prove.push({
    id: c.id, gruppo: "C", breve: c.piatto, titolo: c.piatto, richiesta: filtriTesto(c.filtri), osservare: c.osservare,
    ...lati(c.id, (f) => {
      const e = leggi(f, c.id);
      return e && !e.errore ? { ricetta: e.dati } : errore(e);
    }),
  });
}

for (const i of IDEE) {
  prove.push({
    id: i.id, gruppo: "I", breve: i.descrizione, titolo: `Idee: ${i.descrizione.toLowerCase()}`, richiesta: filtriTesto(i.filtri), osservare: i.osservare,
    ...lati(`${i.id}a`, (f) => {
      const a = leggi(f, `${i.id}a`);
      const b = leggi(f, `${i.id}b`);
      if (!a || a.errore) return errore(a);
      return { idee: a.dati.idee, ricetta: b && !b.errore ? b.dati : null };
    }),
  });
}

for (const v of VARIANTI) {
  prove.push({
    id: v.id, gruppo: "V", breve: v.descrizione, titolo: `Variante: ${v.descrizione.toLowerCase()}`,
    richiesta: `"${v.richiesta}"${v.ricetta ? ` — partendo da: ${v.ricetta.titolo} (${v.ricetta.porzioni} persone), uguale per entrambi` : ""}`,
    osservare: v.osservare,
    ...lati(v.id, (f) => {
      const e = leggi(f, v.id);
      if (!e || e.errore) return errore(e);
      const partenza = v.ricetta ? null : leggi(f, "C1")?.dati ?? null;
      return { ricetta: e.dati.ricetta, modifiche: e.dati.modifiche, partenza };
    }),
  });
}

writeFileSync(uscita, JSON.stringify({ prove }));
console.log(`scritto ${uscita} (${prove.length} prove)`);
