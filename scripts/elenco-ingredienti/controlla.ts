// Controllo preliminare dell'elenco generato e preparazione della pagina di revisione (fase 0c, passo 5).
// Uso: npx tsx scripts/elenco-ingredienti/controlla.ts [file di uscita elenco.json]
// Legge lavoro/grezzo/*.json e, se c'è, lavoro/segnalazioni-claude.json
// ({ "<nome famiglia>": ["testo", ...] }) con le segnalazioni scritte da Claude.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { contaVarianti, indiceNomi, problemiElenco, type ElencoCategoria } from "../../src/domain/ingredienti";
import { normalizzaNome } from "../../src/domain/testo";

const LAVORO = "scripts/elenco-ingredienti/lavoro";
const uscita = process.argv[2];

const categorie = readdirSync(`${LAVORO}/grezzo`)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => JSON.parse(readFileSync(`${LAVORO}/grezzo/${f}`, "utf8")) as { categoria: string; elenco: ElencoCategoria });

const segnalazioni: Record<string, string[]> = {};
const segnala = (famiglia: string, testo: string) => {
  const k = normalizzaNome(famiglia);
  const elenco = (segnalazioni[k] ??= []);
  if (!elenco.includes(testo)) elenco.push(testo);
};

// 1. Controlli di ogni categoria (stesse regole del compito IA).
for (const c of categorie) {
  for (const p of problemiElenco(c.elenco)) console.log(`[${c.categoria}] ${p}`);
}

// 2. Nomi e sinonimi contesi tra categorie diverse.
const famigliaDi = new Map<string, string>(); // chi -> famiglia
for (const c of categorie) for (const f of c.elenco.famiglie) for (const v of f.varianti) {
  famigliaDi.set(`variante "${v.nome}" (${f.nome})`, `${f.nome}|${c.categoria}`);
  for (const s of v.sinonimi) famigliaDi.set(`sinonimo "${s}" di "${v.nome}"`, `${f.nome}|${c.categoria}`);
}
let contesi = 0;
for (const [nome, chi] of indiceNomi(categorie.map((c) => c.elenco))) {
  if (chi.length < 2) continue;
  contesi++;
  for (const x of chi) {
    const [famiglia] = (famigliaDi.get(x) ?? "|").split("|");
    const altri = chi.filter((y) => y !== x).map((y) => `${y} in "${(famigliaDi.get(y) ?? "").split("|")[1]}"`);
    segnala(famiglia, `"${nome}" è usato anche da: ${altri.join("; ")}`);
  }
}

// 3. Segnalazioni di Claude.
const fileClaude = `${LAVORO}/segnalazioni-claude.json`;
let diClaude = 0;
if (existsSync(fileClaude)) {
  const s = JSON.parse(readFileSync(fileClaude, "utf8")) as Record<string, string[]>;
  for (const [famiglia, testi] of Object.entries(s)) for (const t of testi) { segnala(famiglia, t); diClaude++; }
}

const totFam = categorie.reduce((n, c) => n + c.elenco.famiglie.length, 0);
const totVar = categorie.reduce((n, c) => n + contaVarianti(c.elenco), 0);
console.log(`\n${categorie.length} categorie · ${totFam} famiglie · ${totVar} varianti · nomi contesi: ${contesi} · segnalazioni di Claude: ${diClaude} · famiglie segnalate: ${Object.keys(segnalazioni).length}`);

if (uscita) {
  writeFileSync(uscita, JSON.stringify({ categorie: categorie.map((c) => ({ nome: c.categoria, famiglie: c.elenco.famiglie })), segnalazioni }));
  console.log(`scritto ${uscita}`);
}
