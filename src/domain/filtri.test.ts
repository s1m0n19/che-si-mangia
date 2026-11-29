import { describe, expect, it } from "vitest";
import { filtraRicette, NESSUN_FILTRO, tempoTotale, type VoceArchivio } from "./filtri";

const ricette: VoceArchivio[] = [
  { id: 1, titolo: "Risotto alla zucca", portata: "primo", tempoTotaleMin: 40, preferito: false, tag: ["autunno"] },
  { id: 2, titolo: "Parmigiana di melanzane", portata: "secondo", tempoTotaleMin: 90, preferito: true, tag: ["forno", "estate"] },
  { id: 3, titolo: "Frittata di zucchine", portata: "piatto unico", tempoTotaleMin: 20, preferito: true, tag: ["veloce"] },
  { id: 4, titolo: "Tiramisù", portata: "dolce", tempoTotaleMin: 30, preferito: false, tag: ["si prepara prima"] },
];

const titoli = (f: Partial<typeof NESSUN_FILTRO>) => filtraRicette(ricette, { ...NESSUN_FILTRO, ...f }).map((r) => r.titolo);

describe("filtraRicette", () => {
  it("senza filtri restituisce tutto in ordine alfabetico", () => {
    expect(titoli({})).toEqual(["Frittata di zucchine", "Parmigiana di melanzane", "Risotto alla zucca", "Tiramisù"]);
  });

  it("cerca ogni parola nel titolo, senza badare ad accenti e maiuscole", () => {
    expect(titoli({ testo: "tiramisu" })).toEqual(["Tiramisù"]);
    expect(titoli({ testo: "di ZUCCH" })).toEqual(["Frittata di zucchine"]);
    expect(titoli({ testo: "zucca risotto" })).toEqual(["Risotto alla zucca"]);
  });

  it("combina portata, preferiti e tag", () => {
    expect(titoli({ soloPreferiti: true })).toEqual(["Frittata di zucchine", "Parmigiana di melanzane"]);
    expect(titoli({ soloPreferiti: true, portata: "secondo" })).toEqual(["Parmigiana di melanzane"]);
    expect(titoli({ tag: "Forno" })).toEqual(["Parmigiana di melanzane"]);
    expect(titoli({ tag: "forno", portata: "primo" })).toEqual([]);
  });
});

describe("tempoTotale", () => {
  it("somma i tempi indicati e restituisce null se mancano entrambi", () => {
    expect(tempoTotale(10, 15)).toBe(25);
    expect(tempoTotale(null, 15)).toBe(15);
    expect(tempoTotale(null, null)).toBeNull();
  });
});
