// Genera docs/verifiche/anteprima-istruzioni.md con il testo esatto inviato ai modelli.
// Uso: npx tsx scripts/prova-ia/anteprima-istruzioni.ts
import { writeFileSync } from "node:fs";
import {
  promptCreaVariante,
  promptGeneraRicetta,
  promptProponiIdee,
  promptStrutturaRicetta,
  type Contesto,
  type Filtri,
  type Prompt,
} from "../../src/ai/istruzioni";
import type { Ricetta } from "../../src/domain/ricetta";

// Contesto del kit di prova (kit-prova-ia.md §2)
const contesto: Contesto = {
  baseFissa: ["olio extravergine", "sale", "pepe", "aglio", "cipolla", "farina 00", "pasta secca", "riso", "burro", "latte", "uova"],
  stile: "cucina casalinga italiana, ricette pratiche ma fatte bene",
};

const filtri: Filtri = {
  ingredienti: ["zucchine", "uova", "pecorino", "limone"],
  persone: 2,
  restrizioni: [],
  esclusioni: [],
  tempoMaxMin: 30,
  portata: null,
  richiestaLibera: null,
};

const ricetta: Ricetta = {
  titolo: "Spaghetti alla carbonara",
  portata: "primo",
  tag: [],
  porzioni: 4,
  tempoPreparazioneMin: 10,
  tempoCotturaMin: 15,
  difficolta: null,
  attrezzatura: [],
  ingredienti: [
    { gruppo: null, ingrediente: "spaghetti", quantita: 320, unita: "g", quantitaTesto: null, valoreOriginale: null, nota: null, facoltativo: false },
    { gruppo: null, ingrediente: "guanciale", quantita: 150, unita: "g", quantitaTesto: null, valoreOriginale: null, nota: "a listarelle", facoltativo: false },
  ],
  passaggi: ["Rosola il guanciale…", "…"],
  note: null,
};

const sezioni: [string, string, Prompt][] = [
  ["strutturaRicetta", "Testo del quaderno (esempio)", promptStrutturaRicetta("Pasta e piselli (x4)\nsoffriggere 1/2 cipolla, 300 gr piselli, 320g ditalini…", ["cipolla", "pisello"])],
  ["proponiIdee", "Test T3 del kit", promptProponiIdee(contesto, filtri, ["Frittata di zucchine e pecorino"])],
  ["generaRicetta", "Idea scelta da T3", promptGeneraRicetta(contesto, filtri, "Spaghetti zucchine, limone e pecorino — cremosi, pronti in 20 minuti")],
  ["creaVariante", "Test T8 del kit (ricetta abbreviata)", promptCreaVariante(contesto, ricetta, "Fammi una versione vegetariana che resti il più possibile fedele allo spirito della carbonara.")],
];

const parti = [
  "# Anteprima delle istruzioni IA",
  "",
  "> Generato da `scripts/prova-ia/anteprima-istruzioni.ts` a partire da `src/ai/istruzioni.ts`: è il testo **esatto** che ricevono i modelli. Non modificare questo file a mano.",
  "",
  "Per ogni compito: le **istruzioni di sistema** (fisse) e un **messaggio d'esempio** (cambia a ogni richiesta). Lo schema della risposta (`src/domain/ricetta.ts`) viene inviato a parte come formato obbligatorio.",
];
for (const [compito, esempio, p] of sezioni) {
  parti.push("", `## ${compito}`, "", "### Istruzioni di sistema", "", "```text", p.istruzioni, "```", "", `### Messaggio d'esempio — ${esempio}`, "", "```text", p.messaggio, "```");
}
writeFileSync("docs/verifiche/anteprima-istruzioni.md", parti.join("\n") + "\n");
console.log("scritto docs/verifiche/anteprima-istruzioni.md");
