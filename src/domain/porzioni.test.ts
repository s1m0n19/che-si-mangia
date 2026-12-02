import { describe, expect, it } from "vitest";
import { arrotondaDaCucina, ricalcola, righePerPersone } from "./porzioni";

describe("CA-06 ricalcolo porzioni", () => {
  it("160 g di spaghetti per 2 diventano 320 g per 4; «sale q.b.» resta invariato", () => {
    const righe = righePerPersone(
      [
        { quantita: 160, unita: "g" as const, quantitaTesto: null },
        { quantita: null, unita: null, quantitaTesto: "q.b." },
      ],
      2,
      4,
    );
    expect(righe).toEqual([
      { quantita: 320, unita: "g", quantitaTesto: null, arrotondato: false },
      { quantita: null, unita: null, quantitaTesto: "q.b.", arrotondato: false },
    ]);
  });
});

describe("CA-18 arrotondamenti", () => {
  it("da 4 a 6 persone: 5 uova e 380 g di farina arrotondati, 1,5 cucchiai di olio esatti", () => {
    expect(ricalcola(3, "pezzo", 4, 6)).toEqual({ quantita: 5, arrotondato: true });
    expect(ricalcola(1, "cucchiaio", 4, 6)).toEqual({ quantita: 1.5, arrotondato: false });
    expect(ricalcola(250, "g", 4, 6)).toEqual({ quantita: 380, arrotondato: true });
  });
});

describe("regole di arrotondamento §11.5", () => {
  it("pezzi all'intero (minimo 1), cucchiai al mezzo, g/ml a 5 o 10", () => {
    expect(arrotondaDaCucina(0.3, "spicchio")).toBe(1);
    expect(arrotondaDaCucina(2.4, "foglia")).toBe(2);
    expect(arrotondaDaCucina(0.7, "cucchiaino")).toBe(0.5);
    expect(arrotondaDaCucina(1.8, "cucchiaio")).toBe(2);
    expect(arrotondaDaCucina(43, "g")).toBe(45);
    expect(arrotondaDaCucina(97.4, "ml")).toBe(95);
    expect(arrotondaDaCucina(104, "g")).toBe(100);
    expect(arrotondaDaCucina(1234, "ml")).toBe(1230);
  });

  it("sotto i 5 g si arrotonda all'intero, così le dosi piccole non si stravolgono", () => {
    expect(arrotondaDaCucina(3.75, "g")).toBe(4);
    expect(arrotondaDaCucina(0.4, "g")).toBe(1);
  });

  it("alle porzioni di riferimento mostra sempre l'originale", () => {
    expect(ricalcola(3.3, "g", 4, 4)).toEqual({ quantita: 3.3, arrotondato: false });
  });
});
