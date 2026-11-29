// Genera l'elenco iniziale degli ingredienti, una categoria alla volta (fase 0c, passo 4).
// Uso: npx tsx scripts/elenco-ingredienti/genera.ts
// Le categorie vanno in scripts/elenco-ingredienti/lavoro/grezzo/ (escluso da git);
// rilanciando, quelle già generate vengono saltate.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const CARTELLA = "scripts/elenco-ingredienti/lavoro/grezzo";

/** Varianti richieste per categoria (docs/progettazione/fase-0c.md §3). */
const QUANTITA: Record<string, number> = {
  "Verdure e ortaggi": 70,
  Frutta: 35,
  "Erbe aromatiche e spezie": 40,
  "Carne e salumi": 45,
  "Pesce, molluschi e crostacei": 30,
  "Latte, latticini e uova": 15,
  Formaggi: 25,
  "Cereali, farine e amidi": 25,
  "Pasta, riso e pane": 35,
  Legumi: 12,
  "Frutta secca e semi": 15,
  "Oli, grassi, aceti e condimenti": 25,
  "Conserve, sottoli e sottaceti": 15,
  "Dolci e pasticceria": 25,
  "Vini e alcolici da cucina": 8,
  "Dal mondo": 15,
};

async function main() {
  const { generaElencoIngredienti } = await import("../../src/ai");
  const { CATEGORIE, contaVarianti, problemiElenco } = await import("../../src/domain/ingredienti");
  type Elenco = import("../../src/domain/ingredienti").ElencoCategoria;
  mkdirSync(CARTELLA, { recursive: true });

  const generati: Elenco[] = [];
  let costo = 0;
  for (const [i, categoria] of CATEGORIE.entries()) {
    const file = `${CARTELLA}/${String(i + 1).padStart(2, "0")}.json`;
    if (existsSync(file)) {
      generati.push(JSON.parse(readFileSync(file, "utf8")).elenco);
      continue;
    }
    const nomiPresenti = generati.flatMap((e) => e.famiglie.flatMap((f) => f.varianti.map((v) => v.nome)));
    const inizio = Date.now();
    try {
      const r = await generaElencoIngredienti(categoria, QUANTITA[categoria], nomiPresenti);
      costo += r.costoUsd;
      generati.push(r.dati);
      writeFileSync(file, JSON.stringify({ categoria, modello: r.modello, tentativi: r.tentativi, costoUsd: r.costoUsd, elenco: r.dati }, null, 2));
      const fam = r.dati.famiglie.length;
      console.log(`${categoria.padEnd(34)} ${fam} famiglie · ${contaVarianti(r.dati)} varianti · ${r.tentativi} tent. · ${((Date.now() - inizio) / 1000).toFixed(0)} s · ${r.costoUsd.toFixed(4)} $`);
    } catch (e) {
      console.log(`${categoria.padEnd(34)} ERRORE ${(e as Error).message} ${((e as { problemi?: string[] }).problemi ?? []).join(" | ")}`);
    }
  }

  const totale = generati.reduce((n, e) => n + contaVarianti(e), 0);
  const tutti = { famiglie: generati.flatMap((e) => e.famiglie) };
  const doppioni = problemiElenco(tutti).filter((p) => p.startsWith("nome usato più volte") || p.startsWith("famiglia ripetuta"));
  console.log(`\n${generati.length}/${CATEGORIE.length} categorie · ${totale} varianti · costo di questa esecuzione ${costo.toFixed(3)} $ · doppioni tra categorie: ${doppioni.length}`);
}

main();
