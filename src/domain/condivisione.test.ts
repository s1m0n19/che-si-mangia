import { describe, expect, it } from "vitest";
import { testoRicetta } from "./condivisione";
import type { Ricetta, RigaIngrediente } from "./ricetta";

const riga = (ingrediente: string, quantita: number | null, unita: RigaIngrediente["unita"], altro: Partial<RigaIngrediente> = {}): RigaIngrediente => ({
  gruppo: null,
  ingrediente,
  quantita,
  unita,
  quantitaTesto: quantita === null ? "q.b." : null,
  valoreOriginale: null,
  nota: null,
  facoltativo: false,
  ...altro,
});

const zuppa: Ricetta = {
  titolo: "Zuppa di verdure",
  portata: "primo",
  tag: [],
  porzioni: 4,
  tempoPreparazioneMin: 15,
  tempoCotturaMin: 35,
  difficolta: null,
  attrezzatura: [],
  ingredienti: [riga("verdure miste", 800, "g", { nota: "a cubetti" }), riga("patate", 2, "pezzo"), riga("olio extravergine di oliva", 3, "cucchiaio"), riga("sale", null, null), riga("parmigiano", 40, "g", { facoltativo: true })],
  passaggi: ["Taglia verdure e patate.", "Scalda 3 cucchiai di olio e unisci le verdure."],
  note: "Si conserva due giorni in frigo.",
};

describe("Invia ricetta [RF-74]", () => {
  it("testo completo per le persone scelte, con le dosi ricalcolate anche nei passaggi", () => {
    expect(testoRicetta(zuppa, 6)).toBe(
      [
        "Zuppa di verdure",
        "Per 6 persone · Primo · 50 min",
        "",
        "Ingredienti",
        "- 1200 g verdure miste, a cubetti",
        "- 3 patate",
        "- 4,5 cucchiai olio extravergine di oliva",
        "- sale q.b.",
        "- 60 g parmigiano (facoltativo)",
        "",
        "Passaggi",
        "1. Taglia verdure e patate.",
        "2. Scalda 4,5 cucchiai di olio e unisci le verdure.",
        "",
        "Note",
        "Si conserva due giorni in frigo.",
        "",
        "Da «Che si mangia?»",
      ].join("\n"),
    );
  });

  it("intestazioni dei gruppi e niente note se mancano", () => {
    const torta: Ricetta = {
      ...zuppa,
      titolo: "Crostata",
      portata: "dolce",
      porzioni: 8,
      tempoPreparazioneMin: null,
      tempoCotturaMin: null,
      note: null,
      ingredienti: [riga("farina", 300, "g", { gruppo: "Per la frolla" }), riga("burro", 150, "g", { gruppo: "Per la frolla" }), riga("confettura", 350, "g", { gruppo: "Per il ripieno" })],
      passaggi: ["Impasta.", "Farcisci e cuoci."],
    };
    expect(testoRicetta(torta, 8)).toBe(
      ["Crostata", "Per 8 persone · Dolce", "", "Ingredienti", "Per la frolla", "- 300 g farina", "- 150 g burro", "", "Per il ripieno", "- 350 g confettura", "", "Passaggi", "1. Impasta.", "2. Farcisci e cuoci.", "", "Da «Che si mangia?»"].join("\n"),
    );
  });
});
