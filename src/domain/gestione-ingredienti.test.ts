import { describe, expect, it } from "vitest";
import {
  problemiEliminazioneFamiglia,
  problemiEliminazioneVariante,
  problemiFamiglia,
  problemiVariante,
  sinonimiPuliti,
  spostamento,
  unione,
  variantiCheEreditano,
  type DatiElenco,
  type ModificaVariante,
} from "./gestione-ingredienti";

const no = { glutine: false, lattosio: false, carnePesce: false, origineAnimale: false };
const eredita = { glutine: null, lattosio: null, carnePesce: null, origineAnimale: null };

const dati: DatiElenco = {
  famiglie: [
    { id: 1, nome: "pomodoro", categoria: "Verdure e ortaggi", ...no },
    { id: 2, nome: "formaggio", categoria: "Formaggi", ...no, lattosio: true, origineAnimale: true },
    { id: 3, nome: "salsa", categoria: "Oli, grassi, aceti e condimenti", ...no },
  ],
  varianti: [
    { id: 10, familyId: 1, nome: "pomodoro", ...eredita, usi: 2 },
    { id: 11, familyId: 1, nome: "pelati", ...eredita, usi: 3 },
    { id: 12, familyId: 1, nome: "pelati in scatola", ...eredita, usi: 2 },
    { id: 13, familyId: 1, nome: "sugo pronto", ...eredita, glutine: true, usi: 0 },
    { id: 20, familyId: 2, nome: "formaggio", ...eredita, usi: 0 },
    { id: 21, familyId: 2, nome: "parmigiano", ...eredita, lattosio: false, usi: 1 },
    { id: 30, familyId: 3, nome: "salsa", ...eredita, usi: 0 },
  ],
  sinonimi: [
    { id: 100, testo: "pomodori pelati", variantId: 11, familyId: null },
    { id: 101, testo: "pelato", variantId: 11, familyId: null },
    { id: 102, testo: "pelati in latta", variantId: 12, familyId: null },
    { id: 103, testo: "pomodori", variantId: 10, familyId: null },
  ],
};

const variante = (p: Partial<ModificaVariante>): ModificaVariante => ({ id: 11, familyId: 1, nome: "pelati", sinonimi: ["pomodori pelati", "pelato"], ...eredita, ...p });

describe("famiglie", () => {
  it("accetta di mantenere il proprio nome (condiviso con la variante generica)", () => {
    expect(problemiFamiglia({ id: 1, nome: "Pomodoro", categoria: "Verdure e ortaggi", ...no }, dati)).toEqual([]);
  });

  it("rifiuta nomi già usati da altri, categorie sconosciute e proprietà incoerenti", () => {
    expect(problemiFamiglia({ id: null, nome: "pelato", categoria: "Verdure e ortaggi", ...no }, dati)).toEqual(["«pelato» è già un sinonimo di «pelati»"]);
    expect(problemiFamiglia({ id: null, nome: "x", categoria: "Altro", ...no }, dati)).toEqual(["categoria non valida"]);
    expect(problemiFamiglia({ id: null, nome: "x", categoria: "Formaggi", ...no, lattosio: true }, dati)).toEqual([
      "famiglia: contiene lattosio, ma non è di origine animale",
    ]);
  });

  it("controlla anche le varianti che erediterebbero proprietà incoerenti", () => {
    const p = problemiFamiglia({ id: 2, nome: "formaggio", categoria: "Formaggi", ...no, lattosio: true, origineAnimale: false }, dati);
    expect(p).toContain("«formaggio», con le nuove proprietà della famiglia: contiene lattosio, ma non è di origine animale");
    expect(p.some((x) => x.includes("parmigiano"))).toBe(false); // il parmigiano ha lattosio esplicito "no"
  });

  it("elenca le varianti che cambiano perché ereditano", () => {
    expect(variantiCheEreditano(1, no, { ...no, glutine: true }, dati)).toEqual([
      { proprieta: "glutine", varianti: ["pomodoro", "pelati", "pelati in scatola"] },
    ]);
  });
});

describe("varianti e sinonimi", () => {
  it("accetta la variante così com'è e sinonimi nuovi liberi", () => {
    expect(problemiVariante(variante({ sinonimi: ["pomodori pelati", "pelato", "pelati pronti"] }), dati)).toEqual([]);
  });

  it("rifiuta nomi e sinonimi già usati altrove, anche con accenti e maiuscole diversi", () => {
    expect(problemiVariante(variante({ nome: "Sugo Pronto" }), dati)).toEqual(["«sugo pronto» è già l'ingrediente «sugo pronto»"]);
    expect(problemiVariante(variante({ sinonimi: ["pelati in latta"] }), dati)).toEqual(["«pelati in latta» è già un sinonimo di «pelati in scatola»"]);
    expect(problemiVariante(variante({ sinonimi: ["Pelati"] }), dati)).toEqual(["sinonimo ripetuto o uguale al nome: «pelati»"]);
  });

  it("la variante generica non si rinomina da sola", () => {
    expect(problemiVariante(variante({ id: 10, nome: "pomodori rossi", sinonimi: ["pomodori"] }), dati)[0]).toMatch(/rinomina la famiglia/);
    expect(problemiVariante(variante({ id: 10, nome: "pomodoro", sinonimi: ["pomodori"] }), dati)).toEqual([]);
  });

  it("controlla la coerenza con le proprietà effettive", () => {
    expect(problemiVariante(variante({ carnePesce: true }), dati)).toEqual(["ingrediente: carne o pesce, ma non di origine animale"]);
  });

  it("ripulisce i sinonimi", () => {
    expect(sinonimiPuliti("pelati", [" Pelato ", "", "pelato", "PELATI", "pomodori  pelati"])).toEqual(["pelato", "pomodori pelati"]);
  });
});

describe("spostamento", () => {
  it("le proprietà esplicite restano, quelle uguali alla nuova famiglia tornano ereditate", () => {
    // sugo pronto: glutine "sì" esplicito, resta tale nella famiglia salsa (che non ha glutine)
    expect(spostamento(13, 3, dati)).toEqual({ ok: true, proprieta: { ...eredita, glutine: true } });
    // parmigiano: lattosio "no" esplicito; nella famiglia salsa (lattosio no) torna "come la famiglia",
    // e l'origine animale, che ereditava dal formaggio, ora segue la salsa
    expect(spostamento(21, 3, dati)).toEqual({ ok: true, proprieta: eredita });
  });

  it("rifiuta uno spostamento che renderebbe incoerenti le proprietà", () => {
    const conCarne = { ...dati, varianti: dati.varianti.map((v) => (v.id === 13 ? { ...v, carnePesce: true } : v)) };
    expect(spostamento(13, 2, conCarne)).toEqual({ ok: true, proprieta: { ...eredita, glutine: true, carnePesce: true } });
    expect(spostamento(13, 3, conCarne)).toEqual({ ok: false, problemi: ["«sugo pronto» nella nuova famiglia: carne o pesce, ma non di origine animale"] });
  });

  it("la variante generica non si sposta", () => {
    expect(spostamento(10, 3, dati)).toEqual({ ok: false, problemi: ["la variante generica non si sposta: resta con la sua famiglia"] });
  });
});

describe("unione", () => {
  it("le ricette passano all'altro e nome e sinonimi del doppione diventano suoi sinonimi", () => {
    expect(unione(12, 11, dati)).toEqual({ ok: true, effetti: { ricette: 2, nuoviSinonimi: ["pelati in scatola", "pelati in latta"] } });
  });

  it("non unisce la variante generica né un ingrediente con sé stesso", () => {
    expect(unione(10, 11, dati).ok).toBe(false);
    expect(unione(11, 11, dati).ok).toBe(false);
  });
});

describe("eliminazione", () => {
  it("blocca le varianti usate e la generica, permette le altre", () => {
    expect(problemiEliminazioneVariante(11, dati)[0]).toMatch(/usato in 3 ricette/);
    expect(problemiEliminazioneVariante(10, dati)[0]).toMatch(/insieme alla famiglia/);
    expect(problemiEliminazioneVariante(13, dati)).toEqual([]);
  });

  it("una famiglia si elimina solo se nessuna sua variante è usata", () => {
    expect(problemiEliminazioneFamiglia(1, dati)[0]).toMatch(/3 sue varianti sono usate/);
    expect(problemiEliminazioneFamiglia(3, dati)).toEqual([]);
  });
});

describe("vista dell'elenco", () => {
  it("raggruppa per categoria nell'ordine stabilito, con la generica per prima", async () => {
    const { vistaElenco } = await import("./gestione-ingredienti");
    const v = vistaElenco(dati, { 1: 5 });
    expect(v.map((c) => c.categoria)).toEqual(["Verdure e ortaggi", "Formaggi", "Oli, grassi, aceti e condimenti"]);
    expect(v[0].famiglie[0]).toMatchObject({ nome: "pomodoro", usi: 5 });
    expect(v[0].famiglie[0].varianti.map((x) => x.nome)).toEqual(["pomodoro", "pelati", "pelati in scatola", "sugo pronto"]);
    expect(v[0].famiglie[0].varianti[0].generica).toBe(true);
  });
});
