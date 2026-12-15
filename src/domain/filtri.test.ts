import { describe, expect, it } from "vitest";
import { filtraRicette, NESSUN_FILTRO, passaDifficoltaAttrezzi, tempoTotale, type VoceArchivio } from "./filtri";

const ricette: VoceArchivio[] = [
  { id: 1, titolo: "Risotto alla zucca", portata: "primo", tempoTotaleMin: 40, preferito: false, tag: ["autunno"], difficolta: null, attrezzatura: [] },
  { id: 2, titolo: "Parmigiana di melanzane", portata: "secondo", tempoTotaleMin: 90, preferito: true, tag: ["forno", "estate"], difficolta: null, attrezzatura: [] },
  { id: 3, titolo: "Frittata di zucchine", portata: "piatto unico", tempoTotaleMin: 20, preferito: true, tag: ["veloce"], difficolta: null, attrezzatura: [] },
  { id: 4, titolo: "Tiramisù", portata: "dolce", tempoTotaleMin: 30, preferito: false, tag: ["si prepara prima"], difficolta: null, attrezzatura: [] },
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

describe("difficoltà e attrezzi (fase 9)", () => {
  const r = (difficolta: VoceArchivio["difficolta"], attrezzatura: VoceArchivio["attrezzatura"] = []) => ({ difficolta, attrezzatura });
  const f = (difficoltaMax: "facile" | "media" | null, senzaAttrezzi: VoceArchivio["attrezzatura"] = []) => ({ difficoltaMax, senzaAttrezzi });

  it("«Solo facili» e «Facili e medie»; le ricette senza difficoltà passano solo con «Qualsiasi»", () => {
    expect(passaDifficoltaAttrezzi(r("facile"), f("facile"))).toBe(true);
    expect(passaDifficoltaAttrezzi(r("media"), f("facile"))).toBe(false);
    expect(passaDifficoltaAttrezzi(r("media"), f("media"))).toBe(true);
    expect(passaDifficoltaAttrezzi(r("impegnativa"), f("media"))).toBe(false);
    expect(passaDifficoltaAttrezzi(r(null), f("media"))).toBe(false);
    expect(passaDifficoltaAttrezzi(r(null), f(null))).toBe(true);
  });

  it("«senza forno» scarta le ricette che lo usano; anche nell'archivio", () => {
    expect(passaDifficoltaAttrezzi(r("facile", ["forno", "planetaria"]), f(null, ["forno"]))).toBe(false);
    expect(passaDifficoltaAttrezzi(r("facile", ["planetaria"]), f(null, ["forno"]))).toBe(true);
    const conDati = ricette.map((x) => (x.id === 2 ? { ...x, difficolta: "media" as const, attrezzatura: ["forno" as const] } : { ...x, difficolta: "facile" as const }));
    expect(filtraRicette(conDati, { ...NESSUN_FILTRO, senzaAttrezzi: ["forno"] }).map((x) => x.id)).not.toContain(2);
    expect(filtraRicette(conDati, { ...NESSUN_FILTRO, difficoltaMax: "facile" }).map((x) => x.id)).toEqual([3, 1, 4]);
  });
});
