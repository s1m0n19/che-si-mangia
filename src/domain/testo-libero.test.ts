import { describe, expect, it } from "vitest";
import type { VoceIngrediente } from "./suggerimenti";
import { indiceTestoLibero, riconosciTestoLibero } from "./testo-libero";

let id = 0;
const voce = (nome: string, sinonimi: string[] = [], usi = 1): VoceIngrediente => ({ id: ++id, nome, famiglia: nome, categoria: "x", usi, sinonimi });

const voci = [
  voce("zucchina", ["zucchine"]),
  voce("uovo", ["uova"]),
  voce("ricotta"),
  voce("olio"),
  voce("olio extravergine di oliva", ["olio evo"]),
  voce("parmigiano reggiano", ["parmigiano"]),
  voce("pomodoro"),
  voce("pomodorini", ["pomodorino"]),
  voce("pasta"),
  voce("aglio"),
];
const indice = indiceTestoLibero(voci);
const nomi = (testo: string) => riconosciTestoLibero(testo, indice);

describe("ingredienti a parole (SPEC §16, D7)", () => {
  it("frase parlata con quantità e articoli", () => {
    expect(nomi("ho due zucchine, 3 uova e un po' di ricotta")).toEqual({
      trovati: [
        { id: 1, nome: "zucchina", testo: "zucchine" },
        { id: 2, nome: "uovo", testo: "uova" },
        { id: 3, nome: "ricotta", testo: "ricotta" },
      ],
      resti: [],
    });
  });

  it("vince il nome più lungo; i sinonimi valgono; senza doppioni", () => {
    expect(nomi("olio extravergine di oliva, parmigiano e olio evo").trovati.map((t) => t.nome)).toEqual(["olio extravergine di oliva", "parmigiano reggiano"]);
    expect(nomi("dei pomodorini e del pomodoro").trovati.map((t) => t.nome)).toEqual(["pomodorini", "pomodoro"]);
  });

  it("ciò che non è nell'elenco resta da chiedere, senza le parole di contorno", () => {
    expect(nomi("c'è della pasta, un pezzo di stracchino avanzato e mezzo cavolo nero")).toEqual({
      trovati: [{ id: 9, nome: "pasta", testo: "pasta" }],
      resti: ["stracchino", "cavolo nero"],
    });
  });

  it("testo dettato senza virgole", () => {
    expect(nomi("aglio olio e pasta").trovati.map((t) => t.nome)).toEqual(["aglio", "olio", "pasta"]);
    expect(nomi("")).toEqual({ trovati: [], resti: [] });
  });
});
