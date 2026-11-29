// Costruisce l'elenco finale: generato + revisione dell'utente + correzioni (fase 0c, passo 7).
// Uso: npx tsx scripts/elenco-ingredienti/prepara-finale.ts
// Scrive scripts/elenco-ingredienti/elenco-finale.json (versionato: è la fonte della migrazione).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import {
  CATEGORIE,
  contaVarianti,
  ElencoCategoria,
  normalizzaElenco,
  problemiElenco,
  type Categoria,
} from "../../src/domain/ingredienti";
import { applicaCorrezioni } from "./correzioni";

const LAVORO = "scripts/elenco-ingredienti/lavoro";
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const elenchi = new Map<Categoria, ElencoCategoria>();
for (const f of readdirSync(`${LAVORO}/grezzo`).filter((x) => x.endsWith(".json")).sort()) {
  const g = JSON.parse(readFileSync(`${LAVORO}/grezzo/${f}`, "utf8")) as { categoria: Categoria; elenco: ElencoCategoria };
  const fileRevisione = `${LAVORO}/revisione/revisione/${slug(g.categoria)}.json`;
  let elenco = g.elenco;
  if (existsSync(fileRevisione)) {
    const r = JSON.parse(readFileSync(fileRevisione, "utf8"));
    elenco = ElencoCategoria.parse({ famiglie: (r.data ?? r).famiglie });
  }
  elenchi.set(g.categoria, elenco);
}

for (const riga of applicaCorrezioni(elenchi)) console.log(riga);

// Forma canonica, controllo di ogni categoria e di tutto l'elenco insieme.
for (const [c, e] of elenchi) elenchi.set(c, normalizzaElenco(e));
const problemi = [
  ...[...elenchi].flatMap(([c, e]) => problemiElenco(e).map((p) => `[${c}] ${p}`)),
  ...problemiElenco({ famiglie: [...elenchi.values()].flatMap((e) => e.famiglie) })
    .filter((p) => p.startsWith("nome usato più volte") || p.startsWith("famiglia ripetuta")),
];
if (problemi.length) {
  console.error(`\n${problemi.length} problemi:\n${problemi.join("\n")}`);
  process.exit(1);
}

const finale = { categorie: CATEGORIE.map((c) => ({ categoria: c, famiglie: elenchi.get(c)!.famiglie })) };
writeFileSync("scripts/elenco-ingredienti/elenco-finale.json", JSON.stringify(finale, null, 1) + "\n");
const fam = finale.categorie.reduce((n, c) => n + c.famiglie.length, 0);
const varianti = finale.categorie.reduce((n, c) => n + contaVarianti({ famiglie: c.famiglie }), 0);
const sinonimi = finale.categorie.reduce((n, c) => n + c.famiglie.reduce((m, f) => m + f.varianti.reduce((k, x) => k + x.sinonimi.length, 0), 0), 0);
console.log(`\nElenco finale: ${fam} famiglie · ${varianti} varianti · ${sinonimi} sinonimi · nessun problema`);
