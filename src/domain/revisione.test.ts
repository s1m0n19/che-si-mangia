import { describe, expect, it } from "vitest";
import { problemiRicetta } from "./regole";
import {
  famigliaProbabile,
  leggiNumero,
  moduloDa,
  moduloVuoto,
  problemiModulo,
  ricettaDa,
  rigaVuota,
  sposta,
} from "./revisione";
import type { Ricetta, RigaIngrediente } from "./ricetta";

const riga = (p: Partial<RigaIngrediente>): RigaIngrediente => ({
  gruppo: null,
  ingrediente: "zucchina",
  quantita: 500,
  unita: "g",
  quantitaTesto: null,
  valoreOriginale: null,
  nota: null,
  facoltativo: false,
  ...p,
});

const torta: Ricetta = {
  titolo: "Torta salata",
  portata: "piatto unico",
  tag: ["forno"],
  porzioni: 6,
  tempoPreparazioneMin: 25,
  tempoCotturaMin: null,
  difficolta: null,
  attrezzatura: [],
  ingredienti: [
    riga({ gruppo: "Per la base", ingrediente: "pasta brisée", quantita: 1, unita: "pezzo" }),
    riga({ gruppo: "Per il ripieno", quantita: 1.5, unita: "cucchiaio", nota: "a rondelle" }),
    riga({ gruppo: "Per il ripieno", ingrediente: "sale", quantita: null, unita: null, quantitaTesto: "q.b." }),
  ],
  passaggi: ["Uno.", "Due."],
  note: null,
};

describe("leggiNumero", () => {
  it("accetta virgola e punto, rifiuta il resto", () => {
    expect(leggiNumero("1,5")).toBe(1.5);
    expect(leggiNumero(" 200 ")).toBe(200);
    expect(leggiNumero(".5")).toBe(0.5);
    expect(leggiNumero("")).toBeNull();
    expect(leggiNumero("due")).toBeNull();
    expect(leggiNumero("1/2")).toBeNull();
  });
});

describe("modulo ↔ ricetta", () => {
  it("ricostruisce la stessa ricetta passando dal modulo (modifica senza cambiamenti)", () => {
    const m = moduloDa(torta);
    expect(m.divisoInGruppi).toBe(true);
    expect(m.gruppi.map((g) => [g.nome, g.righe.length])).toEqual([["Per la base", 1], ["Per il ripieno", 2]]);
    expect(m.gruppi[1].righe[0].quantita).toBe("1,5");
    expect(ricettaDa(m)).toEqual({ ...torta, note: "", ingredienti: torta.ingredienti.map((r) => ({ ...r, nota: r.nota ?? "" })) });
  });

  it("senza gruppi lascia il gruppo a null e scarta righe e passaggi vuoti", () => {
    const m = moduloDa({ ...torta, ingredienti: torta.ingredienti.map((r) => ({ ...r, gruppo: null })) });
    expect(m.divisoInGruppi).toBe(false);
    m.gruppi[0].righe.push(rigaVuota());
    m.passaggi.push({ chiave: "x", testo: "  " });
    const r = ricettaDa(m)!;
    expect(r.ingredienti).toHaveLength(3);
    expect(r.ingredienti.every((x) => x.gruppo === null)).toBe(true);
    expect(r.passaggi).toEqual(["Uno.", "Due."]);
  });

  it("una riga a parole ignora quantità e unità numeriche", () => {
    const m = moduloDa(torta);
    const sale = m.gruppi[1].righe[1];
    expect(sale.aParole).toBe(true);
    sale.quantita = "3";
    expect(ricettaDa(m)!.ingredienti[2]).toMatchObject({ quantita: null, unita: null, quantitaTesto: "q.b." });
  });

  it("i minuti non interi diventano un problema delle regole", () => {
    const m = moduloDa(torta);
    m.tempoCottura = "dieci";
    expect(problemiRicetta(ricettaDa(m)!)).toContain("tempo di cottura non valido");
  });
});

describe("modulo vuoto e problemi del modulo", () => {
  it("chiede la portata e i nomi dei gruppi", () => {
    const m = moduloVuoto();
    expect(ricettaDa(m)).toBeNull();
    expect(problemiModulo(m)).toEqual(["scegli la portata"]);
    m.portata = "primo";
    m.divisoInGruppi = true;
    expect(problemiModulo(m)).toEqual(["dai un nome a ogni gruppo di ingredienti"]);
  });
});

describe("sposta", () => {
  it("riordina senza modificare l'originale", () => {
    const xs = ["a", "b", "c", "d"];
    expect(sposta(xs, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(sposta(xs, 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(sposta(xs, 1, 9)).toBe(xs);
    expect(xs).toEqual(["a", "b", "c", "d"]);
  });
});

describe("famigliaProbabile", () => {
  const famiglie = [{ nome: "zucchina" }, { nome: "pomodoro" }, { nome: "pomodoro secco" }, { nome: "sale" }];
  it("trova la famiglia contenuta come parola intera, la più lunga", () => {
    expect(famigliaProbabile("Zucchina trombetta", famiglie)?.nome).toBe("zucchina");
    expect(famigliaProbabile("pomodoro secco sott'olio", famiglie)?.nome).toBe("pomodoro secco");
    expect(famigliaProbabile("salsa", famiglie)).toBeNull();
  });
});
