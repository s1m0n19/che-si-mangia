import { describe, expect, it } from "vitest";
import { suggerisciIngredienti, type VoceIngrediente } from "./suggerimenti";

const voce = (id: number, nome: string, usi = 0, sinonimi: string[] = []): VoceIngrediente => ({
  id,
  nome,
  famiglia: nome.split(" ")[0],
  categoria: "Formaggi",
  usi,
  sinonimi,
});

const elenco = [
  voce(1, "parmigiano", 9, ["parmigiano reggiano", "parmigiano-reggiano"]),
  voce(2, "grana padano", 4, ["grana"]),
  voce(3, "pecorino", 1),
  voce(4, "pecorino romano", 12, ["pecorino romano dop"]),
  voce(5, "formaggio grattugiato", 0, ["formaggio da grattugiare"]),
  voce(6, "pomodoro", 3, ["pomodori"]),
];

const nomi = (testo: string) => suggerisciIngredienti(elenco, testo).map((s) => s.nome);

describe("suggerisciIngredienti", () => {
  it("non propone nulla con testo vuoto", () => {
    expect(nomi("  ")).toEqual([]);
  });

  it("a parità di corrispondenza mette prima i più usati [D38]", () => {
    expect(nomi("pecor")).toEqual(["pecorino romano", "pecorino"]);
  });

  it("il nome uguale al testo viene prima di tutto ed è segnato come esatto", () => {
    const s = suggerisciIngredienti(elenco, "Pecorino");
    expect(s[0]).toMatchObject({ nome: "pecorino", esatto: true });
    expect(s[1]).toMatchObject({ nome: "pecorino romano", esatto: false });
  });

  it("trova attraverso i sinonimi e dice quale ha corrisposto [D69]", () => {
    expect(suggerisciIngredienti(elenco, "pomodori")[0]).toMatchObject({ nome: "pomodoro", sinonimo: "pomodori", esatto: true });
    expect(suggerisciIngredienti(elenco, "grana")[0]).toMatchObject({ nome: "grana padano", sinonimo: "grana", esatto: true });
    expect(suggerisciIngredienti(elenco, "gran")[0]).toMatchObject({ nome: "grana padano", sinonimo: null, esatto: false });
  });

  it("riconosce l'inizio di una parola interna prima di una parte di parola", () => {
    expect(nomi("gratt")).toEqual(["formaggio grattugiato"]);
    expect(nomi("romano")).toEqual(["pecorino romano"]);
    expect(nomi("igian")).toEqual(["parmigiano"]);
  });

  it("ignora maiuscole e accenti e rispetta il massimo", () => {
    expect(suggerisciIngredienti(elenco, "PÀRM")[0].nome).toBe("parmigiano");
    expect(suggerisciIngredienti(elenco, "o", 2)).toHaveLength(2);
  });
});

describe("nomiRiconosciuti", () => {
  it("comprende nomi e sinonimi, senza accenti né maiuscole", async () => {
    const { nomiRiconosciuti } = await import("./suggerimenti");
    const nomi = nomiRiconosciuti(elenco);
    expect(nomi.has("pomodori")).toBe(true);
    expect(nomi.has("parmigiano-reggiano")).toBe(true);
    expect(nomi.has("pecorino sardo")).toBe(false);
  });
});
