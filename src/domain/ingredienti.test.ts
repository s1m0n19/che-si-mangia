import { describe, expect, it } from "vitest";
import { ElencoCategoria, normalizzaElenco, problemiElenco, proprietaEffettiva, type FamigliaElenco, type VarianteElenco } from "./ingredienti";

const v = (nome: string, extra: Partial<VarianteElenco> = {}): VarianteElenco => ({
  nome, glutine: null, lattosio: null, carnePesce: null, origineAnimale: null, sinonimi: [], ...extra,
});
const fam = (nome: string, varianti: VarianteElenco[], extra: Partial<FamigliaElenco> = {}): FamigliaElenco => ({
  nome, glutine: false, lattosio: false, carnePesce: false, origineAnimale: false, varianti, ...extra,
});

const pasta = fam("pasta", [v("pasta", { sinonimi: ["paste"] }), v("pasta di riso", { glutine: false })], { glutine: true });

describe("elenco ingredienti", () => {
  it("accetta un elenco corretto, conforme allo schema", () => {
    const e = { famiglie: [pasta, fam("zucchina", [v("zucchina", { sinonimi: ["zucchine", "zucchino"] })])] };
    expect(ElencoCategoria.safeParse(e).success).toBe(true);
    expect(problemiElenco(e)).toEqual([]);
  });

  it("la variante eredita le proprietà della famiglia se non le ridefinisce [D34]", () => {
    expect(proprietaEffettiva(pasta, pasta.varianti[0], "glutine")).toBe(true);
    expect(proprietaEffettiva(pasta, pasta.varianti[1], "glutine")).toBe(false);
  });

  it("normalizza: proprietà uguali alla famiglia diventano null, sinonimi puliti", () => {
    const e = normalizzaElenco({ famiglie: [fam("pasta", [v(" pasta ", { glutine: true, sinonimi: ["Pasta", " paste ", "paste"] })], { glutine: true })] });
    expect(e.famiglie[0].varianti[0]).toMatchObject({ nome: "pasta", glutine: null, sinonimi: ["paste"] });
  });

  it("vuole la variante generica con lo stesso nome della famiglia", () => {
    expect(problemiElenco({ famiglie: [fam("pomodoro", [v("pelati")])] })).toContain("pomodoro: manca la variante generica con lo stesso nome");
  });

  it("segnala nomi e sinonimi contesi, anche con accenti diversi [D69]", () => {
    const e = { famiglie: [fam("caffè", [v("caffè")]), fam("orzo", [v("orzo", { sinonimi: ["caffe"] })])] };
    expect(problemiElenco(e).some((p) => p.startsWith('nome usato più volte: "caffe"'))).toBe(true);
  });

  it("segnala i nomi già presenti in altre categorie", () => {
    expect(problemiElenco({ famiglie: [fam("noce", [v("noce")])] }, new Set(["noce"]))).toContain(
      'già presente in un\'altra categoria: "noce" (variante "noce" (noce))',
    );
  });

  it("carne o pesce implica origine animale", () => {
    const e = { famiglie: [fam("acciuga", [v("acciuga")], { carnePesce: true, origineAnimale: false })] };
    expect(problemiElenco(e)).toContain("acciuga: carne o pesce ma non di origine animale");
  });
});
