import { describe, expect, it } from "vitest";
import { alternaSpunta, avanzamento, giornoDi, passaggioCorrente, spunteValide } from "./cucina";

describe("giorno di riferimento (CA-12: lo stato vale fino a mezzanotte)", () => {
  it("usa il fuso di Roma, non quello del server", () => {
    expect(giornoDi(new Date("2026-12-02T22:30:00Z"))).toBe("2026-12-02"); // 23:30 a Roma
    expect(giornoDi(new Date("2026-12-02T23:30:00Z"))).toBe("2026-12-03"); // 00:30 a Roma
    expect(giornoDi(new Date("2026-07-15T22:30:00Z"))).toBe("2026-07-16"); // ora legale: 00:30
  });
});

describe("spunte", () => {
  it("scarta indici fuori elenco e doppioni, e le tiene in ordine", () => {
    expect(spunteValide([3, 1, 1, -1, 9, 2.5], 5)).toEqual([1, 3]);
  });

  it("alterna una spunta", () => {
    expect(alternaSpunta([0, 2], 1)).toEqual([0, 1, 2]);
    expect(alternaSpunta([0, 1, 2], 1)).toEqual([0, 2]);
  });
});

describe("passaggio corrente e avanzamento", () => {
  it("il corrente è il primo non spuntato, anche se dopo ce ne sono di spuntati", () => {
    expect(passaggioCorrente(6, [0, 1, 3])).toBe(2);
    expect(passaggioCorrente(3, [0, 1, 2])).toBeNull();
  });

  it("dice «passaggio 3 di 6» e la quota spuntata", () => {
    expect(avanzamento(6, [0, 1, 3])).toEqual({ corrente: 3, totale: 6, finita: false, quota: 0.5 });
    expect(avanzamento(4, [])).toEqual({ corrente: 1, totale: 4, finita: false, quota: 0 });
    expect(avanzamento(3, [2, 1, 0])).toEqual({ corrente: 3, totale: 3, finita: true, quota: 1 });
  });

  it("ignora spunte di passaggi che non esistono più (ricetta accorciata)", () => {
    expect(avanzamento(2, [0, 5])).toEqual({ corrente: 2, totale: 2, finita: false, quota: 0.5 });
  });
});

describe("facoltativi da omettere (CA-17)", () => {
  it("barra solo i facoltativi che violano una restrizione attiva", async () => {
    const { daOmettere } = await import("./cucina");
    const no = { glutine: false, lattosio: false, carnePesce: false, origineAnimale: false };
    const righe = [
      { facoltativo: false, proprieta: no },
      { facoltativo: true, proprieta: { ...no, glutine: true } }, // crostini
      { facoltativo: true, proprieta: { ...no, lattosio: true, origineAnimale: true } }, // parmigiano
      { facoltativo: false, proprieta: { ...no, glutine: true } }, // essenziale: non si omette
    ];
    expect([...daOmettere(righe, ["glutine"])]).toEqual([1]);
    expect([...daOmettere(righe, ["glutine", "vegano"])]).toEqual([1, 2]);
    expect([...daOmettere(righe, [])]).toEqual([]);
  });

  it("legge le restrizioni dall'indirizzo ignorando quelle sconosciute", async () => {
    const { leggiRestrizioni } = await import("./cucina");
    expect(leggiRestrizioni("glutine,pippo,vegano")).toEqual(["glutine", "vegano"]);
    expect(leggiRestrizioni(undefined)).toEqual([]);
  });
});
