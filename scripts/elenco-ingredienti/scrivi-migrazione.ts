// Scrive la migrazione di dati con l'elenco iniziale degli ingredienti (fase 0c, passo 7).
// Uso: npx tsx scripts/elenco-ingredienti/scrivi-migrazione.ts <file .sql creato da `drizzle-kit generate --custom`>
import { readFileSync, writeFileSync } from "node:fs";
import type { Categoria, FamigliaElenco } from "../../src/domain/ingredienti";

const destinazione = process.argv[2];
if (!destinazione?.endsWith(".sql")) throw new Error("Indica il file .sql della migrazione");

const { categorie } = JSON.parse(readFileSync("scripts/elenco-ingredienti/elenco-finale.json", "utf8")) as {
  categorie: { categoria: Categoria; famiglie: FamigliaElenco[] }[];
};

const testo = (s: string) => `'${s.replace(/'/g, "''")}'`;
const bool = (b: boolean | null) => (b === null ? "NULL::boolean" : b ? "true" : "false");
const SEP = "\n--> statement-breakpoint\n";

const famiglie: string[] = [];
const varianti: string[] = [];
const sinonimi: string[] = [];
for (const { categoria, famiglie: fs } of categorie)
  for (const f of fs) {
    famiglie.push(`(${testo(f.nome)}, ${testo(categoria)}, ${bool(f.glutine)}, ${bool(f.lattosio)}, ${bool(f.carnePesce)}, ${bool(f.origineAnimale)})`);
    for (const v of f.varianti) {
      varianti.push(`(${testo(f.nome)}, ${testo(v.nome)}, ${bool(v.glutine)}, ${bool(v.lattosio)}, ${bool(v.carnePesce)}, ${bool(v.origineAnimale)})`);
      for (const s of v.sinonimi) sinonimi.push(`(${testo(v.nome)}, ${testo(s)})`);
    }
  }

const sql = [
  `-- Elenco iniziale degli ingredienti (fase 0c, D55): ${famiglie.length} famiglie, ${varianti.length} varianti, ${sinonimi.length} sinonimi.
-- Generato da scripts/elenco-ingredienti/scrivi-migrazione.ts a partire da elenco-finale.json: non modificare a mano.
INSERT INTO "ingredient_family" ("nome", "categoria", "glutine", "lattosio", "carne_pesce", "origine_animale") VALUES
${famiglie.join(",\n")};`,
  `INSERT INTO "ingredient_variant" ("family_id", "nome", "glutine", "lattosio", "carne_pesce", "origine_animale")
SELECT f."id", v.nome, v.glutine, v.lattosio, v.carne_pesce, v.origine_animale
FROM (VALUES
${varianti.join(",\n")}
) AS v(famiglia, nome, glutine, lattosio, carne_pesce, origine_animale)
JOIN "ingredient_family" f ON f."nome" = v.famiglia;`,
  `INSERT INTO "ingredient_synonym" ("variant_id", "testo")
SELECT iv."id", s.testo
FROM (VALUES
${sinonimi.join(",\n")}
) AS s(variante, testo)
JOIN "ingredient_variant" iv ON iv."nome" = s.variante;`,
].join(SEP);

writeFileSync(destinazione, sql + "\n");
console.log(`scritto ${destinazione}: ${famiglie.length} famiglie, ${varianti.length} varianti, ${sinonimi.length} sinonimi`);
