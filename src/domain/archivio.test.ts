import { describe, expect, it } from "vitest";
import { daArchivio, indiceVarianti, pulisciRicetta, pulisciTag, versoArchivio, type RicettaLetta } from "./archivio";
import type { Ricetta, RigaIngrediente } from "./ricetta";
import { problemiRicetta } from "./regole";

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
  titolo: "Torta salata di zucchine e ricotta",
  portata: "piatto unico",
  tag: ["forno", "si prepara prima"],
  porzioni: 6,
  tempoPreparazioneMin: 25,
  tempoCotturaMin: 40,
  difficolta: null,
  attrezzatura: [],
  ingredienti: [
    riga({ gruppo: "Per la base", ingrediente: "pasta brisée", quantita: 1, unita: "pezzo", nota: "rotolo rettangolare" }),
    riga({ gruppo: "Per il ripieno", nota: "a rondelle sottili" }),
    riga({ gruppo: "Per il ripieno", ingrediente: "latte", quantita: 100, unita: "ml", valoreOriginale: "mezzo bicchiere" }),
    riga({ gruppo: "Per il ripieno", ingrediente: "sale", quantita: null, unita: null, quantitaTesto: "q.b." }),
    riga({ gruppo: "Per il ripieno", ingrediente: "semi di sesamo", quantita: 1, unita: "cucchiaio", facoltativo: true }),
  ],
  passaggi: ["Accendi il forno a 180 °C.", "Mescola il ripieno.", "Inforna per 40 minuti."],
  note: "Buona anche tiepida.",
};

const ids: Record<string, number> = { "pasta brisée": 10, zucchina: 20, latte: 30, sale: 40, "semi di sesamo": 50 };

describe("pulisciRicetta", () => {
  it("toglie spazi superflui e trasforma i campi vuoti in null", () => {
    const r = pulisciRicetta({
      ...torta,
      titolo: "  Torta   salata ",
      note: "   ",
      ingredienti: [riga({ ingrediente: "  Zucchina ", gruppo: " ", nota: "", valoreOriginale: "  " })],
    });
    expect(r.titolo).toBe("Torta salata");
    expect(r.note).toBeNull();
    expect(r.ingredienti[0]).toMatchObject({ ingrediente: "zucchina", gruppo: null, nota: null, valoreOriginale: null });
  });

  it("con una quantità a testo azzera quella numerica", () => {
    const r = pulisciRicetta({ ...torta, ingredienti: [riga({ quantitaTesto: "q.b." })] });
    expect(r.ingredienti[0]).toMatchObject({ quantita: null, unita: null, quantitaTesto: "q.b." });
    expect(problemiRicetta({ ...r, ingredienti: r.ingredienti })).toEqual([]);
  });

  it("conserva gli a capo dentro un passaggio", () => {
    expect(pulisciRicetta({ ...torta, passaggi: ["  Prima riga\nseconda riga  "] }).passaggi).toEqual(["Prima riga\nseconda riga"]);
  });
});

describe("difficoltà e attrezzatura (fase 9)", () => {
  it("attrezzi senza doppioni e nell'ordine dell'elenco; passano all'archivio e tornano", () => {
    const r = pulisciRicetta({ ...torta, difficolta: "media", attrezzatura: ["planetaria", "forno", "planetaria"] });
    expect(r.attrezzatura).toEqual(["forno", "planetaria"]);
    const a = versoArchivio(r, () => 1);
    expect(a.ok && [a.ricetta.difficolta, a.ricetta.attrezzatura]).toEqual(["media", ["forno", "planetaria"]]);
  });
});

describe("pulisciTag", () => {
  it("uniforma maiuscole e spazi, toglie vuoti e doppioni anche con accenti diversi", () => {
    expect(pulisciTag(["Forno", " forno ", "", "Più  veloce", "piu veloce", "estate"])).toEqual(["forno", "più veloce", "estate"]);
  });
});

describe("versoArchivio e daArchivio", () => {
  it("converte una ricetta completa e la ricostruisce identica (CA-08)", () => {
    const esito = versoArchivio(torta, (n) => ids[n]);
    expect(esito.ok).toBe(true);
    if (!esito.ok) return;
    const a = esito.ricetta;
    expect(a.porzioniRiferimento).toBe(6);
    expect(a.ingredienti.map((x) => [x.posizione, x.variantId])).toEqual([[0, 10], [1, 20], [2, 30], [3, 40], [4, 50]]);
    expect(a.passaggi[2]).toEqual({ posizione: 2, testo: "Inforna per 40 minuti." });

    // Lettura: righe in ordine sparso, con il nome della variante al posto dell'id.
    const nomeDi = Object.fromEntries(Object.entries(ids).map(([n, id]) => [id, n]));
    const letta: RicettaLetta = {
      ...a,
      ingredienti: [...a.ingredienti].reverse().map(({ variantId, ...x }) => ({ ...x, ingrediente: nomeDi[variantId] })),
      passaggi: [...a.passaggi].reverse(),
      tag: ["si prepara prima", "forno"],
    };
    expect(daArchivio(letta)).toEqual(torta);
  });

  it("segnala, senza doppioni, gli ingredienti che non sono nell'elenco", () => {
    const r = { ...torta, ingredienti: [...torta.ingredienti, riga({ ingrediente: "zucchina trombetta" }), riga({ ingrediente: "zucchina trombetta" })] };
    expect(versoArchivio(r, (n) => ids[n])).toEqual({ ok: false, mancanti: ["zucchina trombetta"] });
  });
});

describe("indiceVarianti", () => {
  const indice = indiceVarianti({
    famiglie: [
      { id: 1, nome: "pomodoro" },
      { id: 2, nome: "zucchina" },
    ],
    varianti: [
      { id: 11, familyId: 1, nome: "pomodoro" },
      { id: 12, familyId: 1, nome: "pelati" },
      { id: 21, familyId: 2, nome: "zucchina" },
    ],
    sinonimi: [
      { testo: "pomodori pelati", variantId: 12, familyId: null },
      { testo: "pomodori", variantId: null, familyId: 1 },
      { testo: "Zucchine", variantId: 21, familyId: null },
    ],
  });

  it("risolve nomi di varianti e sinonimi, senza badare a maiuscole e accenti", () => {
    expect(indice.get("pelati")).toBe(12);
    expect(indice.get("pomodori pelati")).toBe(12);
    expect(indice.get("zucchine")).toBe(21);
  });

  it("porta i sinonimi di famiglia sulla variante generica", () => {
    expect(indice.get("pomodori")).toBe(11);
  });
});
