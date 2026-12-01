/**
 * Ricette di esempio per il database di SVILUPPO (fase 1, passo 7): le 10 ricette strutturate
 * da OpenAI nella prova della fase 0b (scripts/prova-ia/risultati/openai-S*.json, esclusi da git).
 * Mai in produzione: legge solo .env.local, che punta al ramo `dev` di Neon.
 *
 * Uso:
 *   npx tsx --conditions=react-server scripts/esempi/carica-esempi.ts            # prova, non scrive
 *   npx tsx --conditions=react-server scripts/esempi/carica-esempi.ts --scrivi   # scrive
 *
 * Gli ingredienti fuori elenco si ricollegano a una variante esistente (RICOLLEGA) o si creano
 * in una famiglia (CREA), con le proprietà proposte dall'IA nella classificazione.
 * Le ricette con un titolo già presente si saltano: lo script si può rilanciare.
 */
import { config } from "dotenv";
import { existsSync, readFileSync } from "node:fs";
import type { Categoria } from "../../src/domain/ingredienti";
import type { RicettaStrutturata } from "../../src/domain/ricetta";

config({ path: ".env.local", quiet: true });
const scrivi = process.argv.includes("--scrivi");

/** Nome scritto dall'IA → variante già nell'elenco con un altro nome. */
const RICOLLEGA: Record<string, string> = {
  "farina di frumento per tutti gli usi": "farina",
  "burro non salato": "burro",
  "zucchero di canna bruno": "zucchero di canna",
  "goccia di cioccolato semifondente": "goccia di cioccolato",
  "lievito in polvere per dolci": "lievito per dolci",
  "giardiniera sott’olio": "giardiniera",
  "tonno in scatola": "tonno",
};

/** Ingredienti davvero assenti: famiglia esistente (per nome) o nuova (con categoria). */
const CREA: Record<string, { famiglia: string } | { categoria: Categoria }> = {
  "scorza di limone": { famiglia: "limone" },
  maccheroni: { famiglia: "pasta" },
  "ricotta salata": { famiglia: "ricotta" },
  tuorlo: { famiglia: "uovo" },
  latticello: { famiglia: "latte" },
  "riso parboiled": { famiglia: "riso" },
  "marmellata di albicocche": { famiglia: "marmellata" },
  acqua: { categoria: "Oli, grassi, aceti e condimenti" },
  "bicarbonato di sodio": { categoria: "Dolci e pasticceria" },
};

async function main() {
  const { creaIngrediente, caricaIndiceVarianti, elencoPerRevisione } = await import("../../src/data/ingredienti");
  const { salvaRicetta } = await import("../../src/data/ricette");
  const { db } = await import("../../src/data/db");
  const { recipe } = await import("../../src/data/schema");
  const { normalizzaNome } = await import("../../src/domain/testo");

  const host = new URL(process.env.DATABASE_URL ?? "postgresql://x").host;
  console.log(`Database: ${host} (da .env.local) · ${scrivi ? "SCRITTURA" : "prova, nessuna scrittura"}\n`);

  const file = Array.from({ length: 10 }, (_, i) => `scripts/prova-ia/risultati/openai-S${i + 1}.json`).filter((f) => existsSync(f));
  if (!file.length) throw new Error("Risultati della prova 0b non trovati in scripts/prova-ia/risultati/");

  const titoli = new Set((await db.select({ titolo: recipe.titolo }).from(recipe)).map((r) => normalizzaNome(r.titolo)));
  const { famiglie } = await elencoPerRevisione();
  let indice = await caricaIndiceVarianti();

  for (const f of file) {
    const { ricetta, classificazione } = (JSON.parse(readFileSync(f, "utf8")) as { dati: RicettaStrutturata }).dati;
    if (titoli.has(normalizzaNome(ricetta.titolo))) {
      console.log(`= ${ricetta.titolo}: già presente, salto`);
      continue;
    }
    ricetta.ingredienti = ricetta.ingredienti.map((r) => ({ ...r, ingrediente: RICOLLEGA[r.ingrediente] ?? r.ingrediente }));

    for (const riga of ricetta.ingredienti) {
      if (indice.has(normalizzaNome(riga.ingrediente))) continue;
      const dove = CREA[riga.ingrediente];
      const c = classificazione.find((x) => normalizzaNome(x.ingrediente) === normalizzaNome(riga.ingrediente));
      if (!dove || !c) throw new Error(`«${riga.ingrediente}» (${ricetta.titolo}) non è nell'elenco né in RICOLLEGA/CREA`);
      const famiglia =
        "famiglia" in dove
          ? { tipo: "esistente" as const, id: famiglie.find((x) => x.nome === dove.famiglia)?.id ?? -1 }
          : { tipo: "nuova" as const, categoria: dove.categoria };
      if (famiglia.tipo === "esistente" && famiglia.id < 0) throw new Error(`famiglia «${"famiglia" in dove && dove.famiglia}» non trovata`);
      const proprieta = { glutine: c.glutine, lattosio: c.lattosio, carnePesce: c.carnePesce, origineAnimale: c.origineAnimale };
      console.log(`  + ingrediente «${riga.ingrediente}» in ${"famiglia" in dove ? `«${dove.famiglia}»` : `famiglia nuova (${dove.categoria})`} ${JSON.stringify(proprieta)}`);
      if (scrivi) {
        const esito = await creaIngrediente({ nome: riga.ingrediente, famiglia, ...proprieta });
        if (!esito.ok) throw new Error(esito.problemi.join("; "));
        indice = await caricaIndiceVarianti();
      } else indice.set(normalizzaNome(riga.ingrediente), -1);
    }

    if (scrivi) {
      const esito = await salvaRicetta(ricetta, { tipo: "nuova", origine: "manuale", linkOrigine: null, ricettaDiPartenzaId: null });
      if (!esito.ok) throw new Error(`${ricetta.titolo}: ${[...esito.problemi, ...esito.mancanti].join("; ")}`);
      console.log(`✓ ${ricetta.titolo} (id ${esito.id})`);
    } else console.log(`· ${ricetta.titolo}: pronta`);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
