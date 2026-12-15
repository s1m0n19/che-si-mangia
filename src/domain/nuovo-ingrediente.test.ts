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

describe("apostrofi", () => {
  it("uniforma l'apostrofo tipografico dei nomi scritti dall'IA", async () => {
    const { nomeIngrediente } = await import("./nuovo-ingrediente");
    const { pulisciRicetta } = await import("./archivio");
    expect(nomeIngrediente("’Nduja")).toBe("'nduja");
    const r = pulisciRicetta({
      titolo: "x", portata: "primo", tag: [], porzioni: 1, tempoPreparazioneMin: null, tempoCotturaMin: null, difficolta: null, attrezzatura: [], note: null, passaggi: ["a"],
      ingredienti: [{ gruppo: null, ingrediente: "’nduja", quantita: 1, unita: "cucchiaio", quantitaTesto: null, valoreOriginale: null, nota: null, facoltativo: false }],
    });
    expect(r.ingredienti[0].ingrediente).toBe("'nduja");
  });
});
