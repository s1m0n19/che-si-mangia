import { describe, expect, it } from "vitest";
import { nomeIngrediente, problemiNuovoIngrediente, proprietaDaSalvare, type NuovoIngrediente } from "./nuovo-ingrediente";

const base: NuovoIngrediente = {
  nome: "Zucchina  trombetta ",
  famiglia: { tipo: "esistente", id: 7 },
  glutine: false,
  lattosio: false,
  carnePesce: false,
  origineAnimale: false,
};
const presenti = new Set(["zucchina", "zucchine", "bottarga"]);

describe("nuovo ingrediente", () => {
  it("accetta un nome nuovo con proprietà coerenti", () => {
    expect(problemiNuovoIngrediente(base, presenti)).toEqual([]);
    expect(nomeIngrediente(base.nome)).toBe("zucchina trombetta");
  });

  it("rifiuta nomi vuoti o già nell'elenco, anche scritti diversamente", () => {
    expect(problemiNuovoIngrediente({ ...base, nome: "  " }, presenti)).toEqual(["nome mancante"]);
    expect(problemiNuovoIngrediente({ ...base, nome: "Zucchine" }, presenti)).toEqual(["«zucchine» è già nell'elenco"]);
  });

  it("rifiuta carne/pesce o lattosio senza origine animale", () => {
    expect(problemiNuovoIngrediente({ ...base, nome: "x", carnePesce: true }, presenti)).toHaveLength(1);
    expect(problemiNuovoIngrediente({ ...base, nome: "x", lattosio: true }, presenti)).toHaveLength(1);
    expect(problemiNuovoIngrediente({ ...base, nome: "x", lattosio: true, origineAnimale: true }, presenti)).toEqual([]);
  });

  it("salva come null le proprietà uguali alla famiglia [D34]", () => {
    const famiglia = { glutine: false, lattosio: true, carnePesce: false, origineAnimale: true };
    const scelte = { glutine: false, lattosio: false, carnePesce: false, origineAnimale: true };
    expect(proprietaDaSalvare(famiglia, scelte)).toEqual({ glutine: null, lattosio: false, carnePesce: null, origineAnimale: null });
  });
});
