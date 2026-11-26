// Genera docs/verifiche/materiale-prova.md a partire dal materiale in scripts/prova-ia/materiale/.
// Uso: npx tsx scripts/prova-ia/anteprima-materiale.ts
import { writeFileSync } from "node:fs";
import type { Filtri } from "../../src/ai/istruzioni";
import type { Ricetta } from "../../src/domain/ricetta";
import { CLASSICI, IDEE, VARIANTI } from "./materiale/generazione";
import { STRUTTURAZIONE } from "./materiale/strutturazione";

const out: string[] = [
  "# Materiale della prova IA via API",
  "",
  "> Generato da `scripts/prova-ia/anteprima-materiale.ts` a partire da `scripts/prova-ia/materiale/`. Non modificare a mano.",
  "> Testi scritti per la prova: verosimili, non copiati da fonti reali. Riferimento: `docs/progettazione/fase-0b.md` §5.",
  "",
  "| Gruppo | Prove | Chi valuta |",
  "|---|---|---|",
  `| S · Strutturazione | ${STRUTTURAZIONE.length} | Claude, con le risposte attese qui sotto |`,
  `| C · Classici | ${CLASSICI.length} | Tu, alla cieca |`,
  `| I · Idee + ricetta | ${IDEE.length} | Tu, alla cieca |`,
  `| V · Varianti | ${VARIANTI.length} | Tu, alla cieca |`,
];

function filtriTesto(f: Filtri) {
  const p = [
    f.ingredienti.length ? `ingredienti: ${f.ingredienti.join(", ")}` : null,
    `persone: ${f.persone}`,
    f.restrizioni.length ? `restrizioni: ${f.restrizioni.join(", ")}` : null,
    f.esclusioni.length ? `esclusioni: ${f.esclusioni.join(", ")}` : null,
    f.tempoMaxMin ? `tempo massimo: ${f.tempoMaxMin} min` : null,
    f.portata ? `portata: ${f.portata}` : null,
    f.richiestaLibera ? `richiesta: "${f.richiestaLibera}"` : null,
  ];
  return p.filter(Boolean).join(" · ");
}

function quantita(i: Ricetta["ingredienti"][number]) {
  return i.quantitaTesto ?? `${i.quantita} ${i.unita}`;
}

out.push("", "## S · Strutturazione", "");
for (const s of STRUTTURAZIONE) {
  const a = s.atteso;
  out.push(`### ${s.id} · ${s.tipo} — ${s.descrizione}`, "", "```text", s.testo, "```", "", "**Risposta attesa**", "");
  out.push(`- Portata: ${a.portata} · Porzioni: ${a.porzioni} · Preparazione: ${a.tempoPreparazioneMin ?? "null"} · Cottura: ${a.tempoCotturaMin ?? "null"}`);
  out.push("- Ingredienti:");
  for (const i of a.ingredienti) {
    const extra = [i.gruppo ? `gruppo "${i.gruppo}"` : null, i.facoltativo ? "facoltativo" : null, i.accettabile ? `accettabile: ${i.accettabile}` : null].filter(Boolean);
    out.push(`  - ${i.ingrediente}: ${i.quantita}${extra.length ? ` (${extra.join("; ")})` : ""}`);
  }
  out.push(`- Passaggi: ${a.passaggi}`);
  if (a.note) out.push(`- Note: ${a.note}`);
  const cls = a.classificazione.map((c) =>
    `${c.ingrediente} (${Object.entries(c).filter(([k]) => k !== "ingrediente").map(([k, v]) => `${k} ${v ? "sì" : "no"}`).join(", ")})`,
  );
  out.push(`- Classificazione da verificare: ${cls.join("; ")}`, "");
}

out.push("## C · Classici (dal kit)", "", "| # | Kit | Piatto | Parametri | Cosa osservare |", "|---|---|---|---|---|");
for (const c of CLASSICI) out.push(`| ${c.id} | ${c.kit} | ${c.piatto} | ${filtriTesto(c.filtri)} | ${c.osservare} |`);

out.push("", "## I · Idee + ricetta della prima idea", "", "| # | Tipo | Parametri | Cosa osservare |", "|---|---|---|---|");
for (const i of IDEE) out.push(`| ${i.id}${i.kit ? ` (${i.kit})` : ""} | ${i.descrizione} | ${filtriTesto(i.filtri)} | ${i.osservare} |`);

out.push("", "## V · Varianti", "");
for (const v of VARIANTI) {
  out.push(`### ${v.id}${v.kit ? ` (${v.kit})` : ""} — ${v.descrizione}`, "", `**Richiesta**: "${v.richiesta}"`, "", `**Cosa osservare**: ${v.osservare}`, "");
  if (!v.ricetta) {
    out.push("**Ricetta di partenza**: la carbonara scritta dallo stesso modello in C1.", "");
    continue;
  }
  const r = v.ricetta;
  out.push(`**Ricetta di partenza**: ${r.titolo} · ${r.porzioni} persone · prep ${r.tempoPreparazioneMin} min · cottura ${r.tempoCotturaMin} min`, "");
  for (const i of r.ingredienti) out.push(`- ${i.gruppo ? `[${i.gruppo}] ` : ""}${i.ingrediente}: ${quantita(i)}${i.nota ? ` (${i.nota})` : ""}`);
  out.push("");
  r.passaggi.forEach((p, n) => out.push(`${n + 1}. ${p}`));
  out.push("");
}

out.push(
  "## Contesto comune",
  "",
  "Base fissa e stile del kit (§2): *olio extravergine, sale, pepe, aglio, cipolla, farina 00, pasta secca, riso, burro, latte, uova* · *cucina casalinga italiana, ricette pratiche ma fatte bene*.",
);

writeFileSync("docs/verifiche/materiale-prova.md", out.join("\n") + "\n");
console.log("scritto docs/verifiche/materiale-prova.md");
