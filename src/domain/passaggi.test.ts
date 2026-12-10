import { describe, expect, it } from "vitest";
import { passaggiPerPersone, type PezzoPassaggio } from "./passaggi";
import type { RigaIngrediente } from "./ricetta";

type Riga = Pick<RigaIngrediente, "ingrediente" | "quantita" | "unita">;
const riga = (ingrediente: string, quantita: number | null, unita: RigaIngrediente["unita"]): Riga => ({ ingrediente, quantita, unita });

const testo = (pezzi: PezzoPassaggio[]) => pezzi.map((p) => p.testo).join("");
const ricalcolate = (pezzi: PezzoPassaggio[]) => pezzi.filter((p) => p.ricalcolata).map((p) => p.testo);

const risotto = [riga("riso carnaroli", 320, "g"), riga("burro", 30, "g"), riga("brodo vegetale", 1000, "ml"), riga("uovo", 3, "pezzo"), riga("olio extravergine d'oliva", 2, "cucchiaio"), riga("aglio", 1, "spicchio")];

describe("quantità nei passaggi ricalcolate [D29]", () => {
  it("ricalcola le quantità che corrispondono a una riga, con gli arrotondamenti della lista", () => {
    const { passaggi, altreQuantita } = passaggiPerPersone(["A fuoco spento, manteca con i 30 g di burro freddo."], risotto, 4, 6);
    expect(testo(passaggi[0])).toBe("A fuoco spento, manteca con i 45 g di burro freddo.");
    expect(ricalcolate(passaggi[0])).toEqual(["45 g"]);
    expect(altreQuantita).toBe(false);
  });

  it("converte kg e litri, accorda cucchiai e spicchi, ricalcola i pezzi con nome", () => {
    const { passaggi } = passaggiPerPersone(["Porta a bollore 1 l di brodo.", "Scalda 2 cucchiai di olio con 1 spicchio d'aglio.", "Sbatti le 3 uova."], risotto, 4, 8);
    expect(passaggi.map(testo)).toEqual(["Porta a bollore 2 l di brodo.", "Scalda 4 cucchiai di olio con 2 spicchi d'aglio.", "Sbatti le 6 uova."]);
  });

  it("ricalcola anche l'equivalenza tra parentesi subito dopo", () => {
    const { passaggi, altreQuantita } = passaggiPerPersone(["Rosola con 45 ml di olio (3 cucchiai)."], [riga("olio", 45, "ml")], 4, 6);
    expect(testo(passaggi[0])).toBe("Rosola con 70 ml di olio (4,5 cucchiai).");
    expect(altreQuantita).toBe(false);
  });

  it("non tocca tempi, temperature, misure e numeri senza unità", () => {
    const passo = "Cuoci in forno a 180 °C per 40 minuti in uno stampo da 24 cm, poi lascia riposare 2 minuti.";
    const { passaggi, altreQuantita } = passaggiPerPersone([passo], risotto, 4, 6);
    expect(testo(passaggi[0])).toBe(passo);
    expect(ricalcolate(passaggi[0])).toEqual([]);
    expect(altreQuantita).toBe(false);
  });

  it("le quantità non riconosciute restano e fanno comparire l'avviso", () => {
    const { passaggi, altreQuantita } = passaggiPerPersone(["Aggiungi 15 g di burro e 100-150 ml di brodo."], risotto, 4, 6);
    expect(testo(passaggi[0])).toBe("Aggiungi 15 g di burro e 100-150 ml di brodo.");
    expect(altreQuantita).toBe(true);
  });

  it("con un solo pezzo il nome non si accorda: resta com'è, con l'avviso", () => {
    const { passaggi, altreQuantita } = passaggiPerPersone(["Unisci 1 uovo."], [riga("uovo", 1, "pezzo")], 2, 4);
    expect(testo(passaggi[0])).toBe("Unisci 1 uovo.");
    expect(altreQuantita).toBe(true);
  });

  it("alle porzioni della ricetta il testo resta identico", () => {
    const passo = "Manteca con i 30 g di burro e 1,5 kg di niente.";
    const { passaggi } = passaggiPerPersone([passo], risotto, 4, 4);
    expect(testo(passaggi[0])).toBe(passo);
  });
});
