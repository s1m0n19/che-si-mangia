import { describe, expect, it } from "vitest";
import { aPiacere, inBaseFissa, perCategoria, proposteDaRicetta, quantitaSpesa, testoLista, testoProvenienze, unisciVoci, vociDaRighe, type RigaPerSpesa, type VoceLista } from "./spesa";

const riga = (variantId: number, familyId: number, nome: string, quantita: number | null, unita: RigaPerSpesa["unita"], altro: Partial<RigaPerSpesa> = {}): RigaPerSpesa => ({
  variantId,
  familyId,
  nome,
  generica: true,
  quantita,
  unita,
  quantitaTesto: quantita === null ? "q.b." : null,
  facoltativo: false,
  ...altro,
});

const zuppa = [
  riga(1, 1, "verdure miste", 800, "g"),
  riga(2, 2, "patate", 2, "pezzo"),
  riga(3, 3, "cipolla", 1, "pezzo"),
  riga(4, 4, "olio extravergine di oliva", 3, "cucchiaio", { generica: false }),
  riga(5, 5, "sale", null, null),
  riga(6, 6, "parmigiano", 40, "g", { facoltativo: true }),
  riga(7, 7, "basilico", null, null, { quantitaTesto: "1 mazzetto" }),
];
// Base fissa: la cipolla e l'olio generico (copre l'extravergine, D92).
const base = [
  { variantId: 3, familyId: 3, generica: true },
  { variantId: 40, familyId: 4, generica: true },
];

describe("lista della spesa dalla ricetta", () => {
  it("propone le righe per le persone scelte: base fissa e facoltativi senza spunta, q.b. esclusi", () => {
    expect(proposteDaRicetta(zuppa, base, 4, 6)).toEqual([
      { indice: 0, nome: "verdure miste", quantita: "1200 g", preselezionata: true, motivo: null },
      { indice: 1, nome: "patate", quantita: "3", preselezionata: true, motivo: null },
      { indice: 2, nome: "cipolla", quantita: "2", preselezionata: false, motivo: "base fissa" },
      { indice: 3, nome: "olio extravergine di oliva", quantita: "4,5 cucchiai", preselezionata: false, motivo: "base fissa" },
      { indice: 5, nome: "parmigiano", quantita: "60 g", preselezionata: false, motivo: "facoltativo" },
      { indice: 6, nome: "basilico", quantita: "1 mazzetto", preselezionata: true, motivo: null },
    ]);
  });

  it("base fissa: stessa variante, generica della famiglia, o riga generica con una variante in base", () => {
    expect(inBaseFissa({ variantId: 9, familyId: 4, generica: false }, base)).toBe(true);
    expect(inBaseFissa({ variantId: 9, familyId: 8, generica: true }, [{ variantId: 10, familyId: 8, generica: false }])).toBe(true);
    expect(inBaseFissa({ variantId: 9, familyId: 8, generica: false }, [{ variantId: 10, familyId: 8, generica: false }])).toBe(false);
    expect(aPiacere("Q.B.")).toBe(true);
    expect(aPiacere("1 mazzetto")).toBe(false);
  });

  it("crea le voci delle righe scelte, con la provenienza", () => {
    expect(vociDaRighe(zuppa, 4, 6, [0, 1, 4], "Zuppa")).toEqual([
      { variantId: 1, quantita: 1200, unita: "g", quantitaTesto: null, provenienze: [{ titolo: "Zuppa", testo: "1200 g" }] },
      { variantId: 2, quantita: 3, unita: "pezzo", quantitaTesto: null, provenienze: [{ titolo: "Zuppa", testo: "3" }] },
    ]);
  });
});

describe("somma delle voci", () => {
  const voce = (variantId: number, quantita: number | null, unita: RigaPerSpesa["unita"], titolo: string, quantitaTesto: string | null = null) => ({
    variantId,
    quantita,
    unita,
    quantitaTesto,
    provenienze: [{ titolo, testo: quantita === null ? (quantitaTesto ?? "") : `${quantita} ${unita}` }],
  });

  it("stessa variante e unità si sommano; unità diverse restano separate; testo uguale si unisce", () => {
    const esistenti = [
      { id: 1, ...voce(10, 40, "g", "Carbonara") },
      { id: 2, ...voce(11, null, null, "Pesto", "1 mazzetto") },
    ];
    const u = unisciVoci(esistenti, [voce(10, 80, "g", "Parmigiana"), voce(10, 2, "cucchiaio", "Parmigiana"), voce(11, null, null, "Caprese", "1 Mazzetto"), voce(12, 3, "pezzo", "Parmigiana")]);
    expect(u.aggiorna).toEqual([
      { id: 1, quantita: 120, provenienze: [{ titolo: "Carbonara", testo: "40 g" }, { titolo: "Parmigiana", testo: "80 g" }] },
      { id: 2, quantita: null, provenienze: [{ titolo: "Pesto", testo: "1 mazzetto" }, { titolo: "Caprese", testo: "1 Mazzetto" }] },
    ]);
    expect(u.inserisci.map((x) => [x.variantId, x.quantita, x.unita])).toEqual([
      [10, 2, "cucchiaio"],
      [12, 3, "pezzo"],
    ]);
  });

  it("due righe nuove uguali diventano una sola voce", () => {
    const u = unisciVoci([], [voce(10, 100, "g", "Torta"), voce(10, 50, "g", "Torta")]);
    expect(u.inserisci).toHaveLength(1);
    expect(u.inserisci[0].quantita).toBe(150);
  });
});

describe("come si mostra la lista", () => {
  const v = (id: number, nome: string, categoria: string, quantita: number, unita: RigaPerSpesa["unita"], spuntata = false): VoceLista => ({
    id,
    variantId: id,
    nome,
    categoria,
    quantita,
    unita,
    quantitaTesto: null,
    provenienze: [],
    spuntata,
  });

  it("kg e litri da 1000 in su; provenienze sommate", () => {
    expect(quantitaSpesa({ quantita: 1500, unita: "g", quantitaTesto: null })).toBe("1,5 kg");
    expect(quantitaSpesa({ quantita: 750, unita: "ml", quantitaTesto: null })).toBe("750 ml");
    expect(quantitaSpesa({ quantita: 2000, unita: "ml", quantitaTesto: null })).toBe("2 l");
    expect(testoProvenienze([{ titolo: "Parmigiana", testo: "80 g" }])).toBe("Parmigiana");
    expect(testoProvenienze([{ titolo: "Carbonara", testo: "40 g" }, { titolo: "Parmigiana", testo: "80 g" }])).toBe("Carbonara 40 g + Parmigiana 80 g");
  });

  it("per categoria nell'ordine dell'elenco; il testo da inviare salta le spuntate", () => {
    const voci = [v(1, "parmigiano", "Formaggi", 120, "g"), v(2, "melanzane", "Verdure e ortaggi", 1500, "g"), v(3, "basilico", "Verdure e ortaggi", 1, "pezzo"), v(4, "passata", "Conserve, sottoli e sottaceti", 700, "g", true)];
    expect(perCategoria(voci).map((g) => [g.categoria, g.voci.map((x) => x.nome)])).toEqual([
      ["Verdure e ortaggi", ["basilico", "melanzane"]],
      ["Formaggi", ["parmigiano"]],
      ["Conserve, sottoli e sottaceti", ["passata"]],
    ]);
    expect(testoLista(voci)).toBe(["Lista della spesa", "", "Verdure e ortaggi", "- 1 basilico", "- 1,5 kg melanzane", "", "Formaggi", "- 120 g parmigiano"].join("\n"));
  });
});
