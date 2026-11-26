// Prova di fumo del modulo ai/: una strutturazione per fornitore, con schema completo.
// Uso: npx tsx scripts/prova-ia/fumo.ts
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const TESTO = `Pasta e piselli della nonna (x4)
soffriggere 1/2 cipolla e 2 spicchi d'aglio in olio, aggiungere 300 gr piselli surgelati e un mestolo di brodo, 10 min.
buttare 320g ditalini, finire di cuocere nel sugo aggiungendo brodo. parmigiano a piacere, pepe.
Si può aggiungere pancetta (100g) all'inizio.`;

const ISTRUZIONI_PROVVISORIE = `Sei un assistente che trasforma testi di ricette in dati strutturati, in italiano.
Riporta fedelmente il testo senza inventare dosi. Nomi degli ingredienti al singolare e senza preparazione.
Quantità in unità metriche; usa la quantità a testo (es. "q.b.") quando il testo non indica una dose.
Classifica ogni ingrediente con famiglia e proprietà.`;

async function main() {
  const { eseguiCompito } = await import("../../src/ai/esegui");
  const { fornitoreOpenAI } = await import("../../src/ai/fornitori/openai");
  const { fornitoreAnthropic } = await import("../../src/ai/fornitori/anthropic");
  const { registraUso } = await import("../../src/ai/registro");
  const { RicettaStrutturata } = await import("../../src/domain/ricetta");
  const { problemiStrutturata } = await import("../../src/domain/regole");

  const esiti = await Promise.allSettled(
    [fornitoreOpenAI(), fornitoreAnthropic()].map(async (fornitore) => {
      const inizio = Date.now();
      const r = await eseguiCompito({
        fornitore,
        compito: "strutturaRicetta",
        istruzioni: ISTRUZIONI_PROVVISORIE,
        messaggio: TESTO,
        schema: RicettaStrutturata,
        problemi: problemiStrutturata,
        ragionamento: "medium",
        registra: registraUso,
      });
      return { fornitore: fornitore.nome, secondi: (Date.now() - inizio) / 1000, ...r };
    }),
  );

  for (const esito of esiti) {
    if (esito.status === "rejected") {
      console.log("ERRORE", esito.reason);
      continue;
    }
    const { fornitore, modello, tentativi, costoUsd, secondi, dati } = esito.value;
    console.log(`\n=== ${fornitore} (${modello}) · ${tentativi} tentativo/i · ${secondi.toFixed(1)} s · ${costoUsd.toFixed(5)} $`);
    const r = dati.ricetta;
    console.log(`${r.titolo} · ${r.portata} · ${r.porzioni} persone · prep ${r.tempoPreparazioneMin} · cottura ${r.tempoCotturaMin}`);
    for (const i of r.ingredienti) {
      const q = i.quantitaTesto ?? `${i.quantita} ${i.unita}`;
      console.log(`  - ${i.ingrediente}: ${q}${i.nota ? ` (${i.nota})` : ""}${i.facoltativo ? " [facoltativo]" : ""}`);
    }
    r.passaggi.forEach((p, n) => console.log(`  ${n + 1}. ${p}`));
    if (r.note) console.log(`  Note: ${r.note}`);
    console.log("  Classificazione:", dati.classificazione.map((c) => `${c.ingrediente}→${c.famiglia}${c.glutine ? " G" : ""}${c.lattosio ? " L" : ""}${c.carnePesce ? " CP" : ""}${c.origineAnimale ? " A" : ""}`).join(", "));
  }
}

main();
