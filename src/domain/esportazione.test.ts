import { describe, expect, it } from "vitest";
import {
  copiaDaRifare,
  testoPromemoria,
  creaFileExport,
  descriviUltimoExport,
  durataIso,
  leggiFileExport,
  nomeFileExport,
  ricetteCheSpariscono,
  riepilogo,
  versoSchemaOrg,
  type DatiExport,
} from "./esportazione";

const t = "2026-11-02T10:00:00.000Z";

function dati(): DatiExport {
  return {
    ricette: [
      {
        id: 7,
        titolo: "Spaghetti aglio e olio",
        portata: "primo",
        porzioni: 2,
        tempoPreparazioneMin: 5,
        tempoCotturaMin: 10,
        difficolta: "facile",
        attrezzatura: [],
        note: "Con il peperoncino è meglio.",
        preferito: true,
        origine: "manuale",
        linkOrigine: null,
        ricettaDiPartenzaId: null,
        creataIl: t,
        modificataIl: t,
        apertaIl: null,
        tag: [1],
        ingredienti: [
          { gruppo: null, varianteId: 10, quantita: 160, unita: "g", quantitaTesto: null, valoreOriginale: null, nota: null, facoltativo: false },
          { gruppo: null, varianteId: 11, quantita: 2, unita: "spicchio", quantitaTesto: null, valoreOriginale: null, nota: "a fettine", facoltativo: false },
          { gruppo: null, varianteId: 12, quantita: null, unita: null, quantitaTesto: "q.b.", valoreOriginale: null, nota: null, facoltativo: true },
        ],
        passaggi: ["Lessa la pasta.", "Scalda olio e aglio, unisci la pasta."],
      },
      { ...ricettaVuota(8, "Spaghetti aglio, olio e pomodorini"), ricettaDiPartenzaId: 7 },
    ],
    ingredienti: {
      famiglie: [
        { id: 1, nome: "pasta", categoria: "Pasta, riso e pane", glutine: true, lattosio: false, carnePesce: false, origineAnimale: false, creatoIl: t },
        { id: 2, nome: "aglio", categoria: "Verdure e ortaggi", glutine: false, lattosio: false, carnePesce: false, origineAnimale: false, creatoIl: t },
        { id: 3, nome: "peperoncino", categoria: "Erbe aromatiche e spezie", glutine: false, lattosio: false, carnePesce: false, origineAnimale: false, creatoIl: t },
      ],
      varianti: [
        { id: 10, famigliaId: 1, nome: "spaghetti", glutine: null, lattosio: null, carnePesce: null, origineAnimale: null, creatoIl: t },
        { id: 11, famigliaId: 2, nome: "aglio", glutine: null, lattosio: null, carnePesce: null, origineAnimale: null, creatoIl: t },
        { id: 12, famigliaId: 3, nome: "peperoncino", glutine: null, lattosio: null, carnePesce: null, origineAnimale: null, creatoIl: t },
      ],
      sinonimi: [
        { id: 100, testo: "spaghetto", varianteId: 10, famigliaId: null },
        { id: 101, testo: "pasta secca", varianteId: null, famigliaId: 1 },
      ],
    },
    tag: [{ id: 1, nome: "veloce" }],
    baseFissa: [11],
    impostazioni: { stileCucina: "Cucina di casa", tettoEur: 3 },
  };
}

function ricettaVuota(id: number, titolo: string): DatiExport["ricette"][number] {
  return {
    id,
    titolo,
    portata: "primo",
    porzioni: 4,
    tempoPreparazioneMin: null,
    tempoCotturaMin: null,
    difficolta: null,
    attrezzatura: ["forno"],
    note: null,
    preferito: false,
    origine: "ia",
    linkOrigine: null,
    ricettaDiPartenzaId: null,
    creataIl: t,
    modificataIl: t,
    apertaIl: t,
    tag: [],
    ingredienti: [],
    passaggi: [],
  };
}

const adesso = new Date("2026-12-14T09:00:00Z");

describe("CA-15 file dati completo e reimportabile [D52, D79]", () => {
  it("un file appena creato, passato per il testo JSON, si rilegge identico", () => {
    const file = creaFileExport(dati(), adesso);
    const esito = leggiFileExport(JSON.parse(JSON.stringify(file)));
    expect(esito).toEqual({ ok: true, file });
    expect(file).toMatchObject({ formato: "che-si-mangia-export", versione: 2, esportatoIl: "2026-12-14T09:00:00.000Z" });
  });

  it("rifiuta file di altro tipo o di una versione più recente, senza toccare niente", () => {
    expect(leggiFileExport({ "@context": "https://schema.org" })).toMatchObject({ ok: false });
    const futuro = { ...creaFileExport(dati(), adesso), versione: 3 };
    const esito = leggiFileExport(futuro);
    expect(esito.ok).toBe(false);
    if (!esito.ok) expect(esito.problemi[0]).toContain("versione più recente");
  });

  it("un file della versione 1 (senza difficoltà e attrezzatura) si rilegge e si converte", () => {
    const file = creaFileExport(dati(), adesso);
    const v1 = { ...file, versione: 1, dati: { ...file.dati, ricette: file.dati.ricette.map((r) => ({ ...r, difficolta: undefined, attrezzatura: undefined })) } };
    const esito = leggiFileExport(JSON.parse(JSON.stringify(v1)));
    expect(esito.ok).toBe(true);
    if (esito.ok) {
      expect(esito.file.versione).toBe(2);
      expect(esito.file.dati.ricette.map((r) => [r.difficolta, r.attrezzatura])).toEqual([
        [null, []],
        [null, []],
      ]);
    }
  });

  it("segnala i collegamenti rotti e i nomi doppi", () => {
    const d = dati();
    d.ingredienti.varianti.push({ ...d.ingredienti.varianti[0], id: 13, nome: "Spaghetti", famigliaId: 99 });
    d.ricette[0].ingredienti[0].varianteId = 404;
    d.ricette[0].ingredienti[1].quantitaTesto = "2 spicchi";
    d.ricette[1].ricettaDiPartenzaId = 55;
    d.ingredienti.sinonimi.push({ id: 102, testo: "orfano", varianteId: null, famigliaId: null });
    d.baseFissa.push(77);
    const esito = leggiFileExport(creaFileExport(d, adesso));
    expect(esito.ok).toBe(false);
    if (esito.ok) return;
    expect(esito.problemi).toEqual(
      expect.arrayContaining([
        "Nome di variante doppio: spaghetti",
        "La variante «Spaghetti» punta a una famiglia che non c'è (99)",
        "«Spaghetti aglio e olio», ingrediente 1: variante che non c'è (404)",
        "«Spaghetti aglio e olio», ingrediente 2: serve quantità con unità oppure quantità a testo",
        "«Spaghetti aglio, olio e pomodorini» nasce da una ricetta che non c'è (55)",
        "Il sinonimo «orfano» deve appartenere a una variante oppure a una famiglia",
        "La base fissa contiene una variante che non c'è (77)",
      ]),
    );
  });

  it("riassume il contenuto e trova le ricette che il ripristino eliminerebbe", () => {
    expect(riepilogo(dati())).toEqual({ ricette: 2, famiglie: 3, varianti: 3, sinonimi: 2, tag: 1, baseFissa: 1 });
    expect(ricetteCheSpariscono(dati(), [{ id: 7, titolo: "Spaghetti aglio e olio" }, { id: 9, titolo: "Torta di mele" }])).toEqual(["Torta di mele"]);
  });
});

describe("export schema.org/Recipe [RF-71]", () => {
  it("una Recipe per ricetta, con ingredienti come testo e passaggi come HowToStep", () => {
    const [r] = versoSchemaOrg(dati())["@graph"];
    expect(r).toMatchObject({
      "@type": "Recipe",
      name: "Spaghetti aglio e olio",
      recipeCategory: "Primo",
      recipeYield: "2 persone",
      prepTime: "PT5M",
      cookTime: "PT10M",
      totalTime: "PT15M",
      keywords: "veloce",
      description: "Con il peperoncino è meglio.",
      recipeIngredient: ["160 g spaghetti", "2 spicchi aglio, a fettine", "q.b. peperoncino (facoltativo)"],
      recipeInstructions: [
        { "@type": "HowToStep", text: "Lessa la pasta." },
        { "@type": "HowToStep", text: "Scalda olio e aglio, unisci la pasta." },
      ],
    });
  });

  it("durate ISO 8601", () => {
    expect(durataIso(0)).toBe("PT0M");
    expect(durataIso(45)).toBe("PT45M");
    expect(durataIso(60)).toBe("PT1H");
    expect(durataIso(75)).toBe("PT1H15M");
  });
});

describe("ultima copia e promemoria [RF-73]", () => {
  it("nome del file con il giorno di Roma", () => {
    expect(nomeFileExport(new Date("2026-12-13T23:30:00Z"))).toBe("che-si-mangia-2026-12-14.json");
    expect(nomeFileExport(adesso, "schema-org")).toBe("che-si-mangia-schema-org-2026-12-14.json");
  });

  it("descrive l'ultima copia", () => {
    expect(descriviUltimoExport(null, adesso)).toBeNull();
    expect(descriviUltimoExport(new Date("2026-12-14T07:00:00Z"), adesso)).toBe("Ultima copia oggi");
    expect(descriviUltimoExport(new Date("2026-11-02T10:00:00Z"), adesso)).toBe("Ultima copia il 2 novembre, 42 giorni fa");
  });

  it("testo del promemoria", () => {
    expect(testoPromemoria(null, 3)).toBe("Non hai ancora scaricato una copia dell'archivio.");
    expect(testoPromemoria(new Date("2026-11-02T10:00:00Z"), 4)).toBe("L'ultima è del 2 novembre: da allora hai aggiunto 4 ricette.");
    expect(testoPromemoria(new Date("2026-11-02T10:00:00Z"), 0)).toBe("L'ultima è del 2 novembre.");
  });

  it("chiede una copia dopo 30 giorni, o se non c'è mai stata e ci sono ricette", () => {
    expect(copiaDaRifare(null, adesso, 0)).toBe(false);
    expect(copiaDaRifare(null, adesso, 3)).toBe(true);
    expect(copiaDaRifare(new Date("2026-11-20T09:00:00Z"), adesso, 3)).toBe(false);
    expect(copiaDaRifare(new Date("2026-11-02T09:00:00Z"), adesso, 3)).toBe(true);
  });
});
