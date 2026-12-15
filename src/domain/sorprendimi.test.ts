import { describe, expect, it } from "vitest";
import type { Risultato } from "./ricerca";
import { candidatiSorpresa, daQuantoNonLaApri, pescaSorpresa } from "./sorprendimi";

const GIORNO = 24 * 60 * 60 * 1000;
const adesso = Date.parse("2026-12-15T18:00:00Z");

const ris = (id: number, giorniFa: number | null, mancanti = 0): Risultato => ({
  ricetta: { id, titolo: `R${id}`, portata: "primo", tempoTotaleMin: 30, preferito: false, difficolta: null, attrezzatura: [], apertaIl: giorniFa === null ? null : adesso - giorniFa * GIORNO, righe: [] },
  mancanti: Array.from({ length: mancanti }, (_, i) => ({ variantId: 100 + i, nome: `x${i}`, stasera: false })),
  variantiDiverse: [],
  ometti: [],
});

describe("Sorprendimi [D101]", () => {
  it("pesca tra le fattibili non aperte negli ultimi 7 giorni", () => {
    const esito = { fattibili: [ris(1, 2), ris(2, 10), ris(3, null)], mancaQualcosa: [ris(4, 30, 1)] };
    expect(candidatiSorpresa(esito, adesso).map((r) => r.ricetta.id)).toEqual([2, 3]);
  });

  it("senza fattibili utili, tra quelle a cui manca un solo ingrediente", () => {
    const esito = { fattibili: [ris(1, 1)], mancaQualcosa: [ris(4, 30, 1), ris(5, 30, 2), ris(6, 3, 1)] };
    expect(candidatiSorpresa(esito, adesso).map((r) => r.ricetta.id)).toEqual([4]);
    expect(candidatiSorpresa({ fattibili: [], mancaQualcosa: [] }, adesso)).toEqual([]);
  });

  it("«Un'altra» non ripete finché non le ha proposte tutte, poi ricomincia senza ripetere l'ultima", () => {
    const candidati = [ris(1, null), ris(2, null), ris(3, null)];
    const primo = pescaSorpresa(candidati, [], () => 0)!;
    expect(primo.scelta.ricetta.id).toBe(1);
    const secondo = pescaSorpresa(candidati, primo.giro, () => 0)!;
    expect(secondo.scelta.ricetta.id).toBe(2);
    const terzo = pescaSorpresa(candidati, secondo.giro, () => 0.99)!;
    expect(terzo.scelta.ricetta.id).toBe(3);
    const quarto = pescaSorpresa(candidati, terzo.giro, () => 0.99)!;
    expect(quarto.scelta.ricetta.id).toBe(2);
    expect(quarto.giro).toEqual([2]);
    expect(pescaSorpresa([], [], () => 0)).toBeNull();
  });

  it("dice da quanto non la apri", () => {
    expect(daQuantoNonLaApri(null, adesso)).toBe("mai aperta");
    expect(daQuantoNonLaApri(adesso - 9 * GIORNO, adesso)).toBe("non la apri da 9 giorni");
    expect(daQuantoNonLaApri(adesso - 22 * GIORNO, adesso)).toBe("non la apri da 3 settimane");
    expect(daQuantoNonLaApri(adesso - 100 * GIORNO, adesso)).toBe("non la apri da 3 mesi");
  });
});
