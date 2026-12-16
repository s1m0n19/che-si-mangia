import { describe, expect, it } from "vitest";
import { problemiClassificazioneRicette, problemiIdee, problemiIngredientiRiconosciuti, problemiRicetta, problemiSostituzioni, problemiStrutturata, problemiVariante } from "./regole";
import { Ricetta, type RigaIngrediente } from "./ricetta";

const riga = (r: Partial<RigaIngrediente> = {}): RigaIngrediente => ({
  gruppo: null,
  ingrediente: "spaghetti",
  quantita: 320,
  unita: "g",
  quantitaTesto: null,
  valoreOriginale: null,
  nota: null,
  facoltativo: false,
  ...r,
});

const ricetta = (r: Partial<Ricetta> = {}): Ricetta => ({
  titolo: "Pasta zucchine e pecorino",
  portata: "primo",
  tag: [],
  porzioni: 4,
  tempoPreparazioneMin: 10,
  tempoCotturaMin: 15,
  difficolta: null,
  attrezzatura: [],
  ingredienti: [riga(), riga({ ingrediente: "sale", quantita: null, unita: null, quantitaTesto: "q.b." })],
  passaggi: ["Cuoci la pasta.", "Manteca con il pecorino."],
  note: null,
  ...r,
});

describe("problemiRicetta", () => {
  it("accetta una ricetta corretta, conforme anche allo schema", () => {
    expect(problemiRicetta(ricetta())).toEqual([]);
    expect(Ricetta.safeParse(ricetta()).success).toBe(true);
  });

  it("vuole la quantità numerica con unità oppure a testo, non entrambe né nessuna [D58]", () => {
    expect(problemiRicetta(ricetta({ ingredienti: [riga({ quantitaTesto: "q.b." })] }))).toContain(
      "ingrediente 1 (spaghetti): quantità sia numerica sia a testo",
    );
    expect(problemiRicetta(ricetta({ ingredienti: [riga({ quantita: null, unita: null })] }))).toContain(
      "ingrediente 1 (spaghetti): quantità mancante",
    );
    expect(problemiRicetta(ricetta({ ingredienti: [riga({ unita: null })] }))).toContain(
      "ingrediente 1 (spaghetti): quantità numerica senza unità o viceversa",
    );
    expect(problemiRicetta(ricetta({ ingredienti: [riga({ quantita: 0 })] }))).toContain(
      "ingrediente 1 (spaghetti): quantità non positiva",
    );
  });

  it("accetta i pezzi con nome e la nota di preparazione [D82, D84]", () => {
    const aglio = riga({ ingrediente: "aglio", quantita: 2, unita: "spicchio", nota: "schiacciato" });
    expect(problemiRicetta(ricetta({ ingredienti: [aglio] }))).toEqual([]);
  });

  it("vuole gruppi su tutte le righe o su nessuna [D83]", () => {
    const misti = [riga({ gruppo: "Per la frolla" }), riga({ ingrediente: "marmellata" })];
    expect(problemiRicetta(ricetta({ ingredienti: misti }))).toContain("gruppi assegnati solo ad alcuni ingredienti");
    const tutti = misti.map((r) => ({ ...r, gruppo: r.gruppo ?? "Per il ripieno" }));
    expect(problemiRicetta(ricetta({ ingredienti: tutti }))).toEqual([]);
  });

  it("segnala porzioni, ingredienti e passaggi mancanti", () => {
    const p = problemiRicetta(ricetta({ titolo: " ", porzioni: 0, ingredienti: [], passaggi: ["", "ok"] }));
    expect(p).toEqual(["titolo mancante", "porzioni non valide (almeno 1)", "nessun ingrediente", "passaggio 1 vuoto"]);
  });
});

describe("problemiStrutturata", () => {
  it("vuole una classificazione per ogni ingrediente", () => {
    const classificazione = [
      { ingrediente: "Spaghetti", famiglia: "pasta", categoria: "Pasta, riso e pane" as const, glutine: true, lattosio: false, carnePesce: false, origineAnimale: false },
    ];
    expect(problemiStrutturata({ ricetta: ricetta(), classificazione })).toEqual(["ingrediente non classificato: sale"]);
  });
});

describe("problemiIdee e problemiVariante", () => {
  const idea = { titolo: "Frittata", descrizione: "Veloce e soffice", portata: "secondo" as const, tempoTotaleMin: 20 };

  it("vuole 3 o 4 idee complete", () => {
    expect(problemiIdee({ idee: [idea, idea, idea] })).toEqual([]);
    expect(problemiIdee({ idee: [idea, idea] })).toEqual(["servono 3 o 4 idee, ricevute 2"]);
    expect(problemiIdee({ idee: [idea, idea, { ...idea, tempoTotaleMin: 0 }] })).toEqual(["idea 3: tempo non valido"]);
  });

  it("vuole la sintesi delle modifiche nella variante", () => {
    const classificazione = ricetta().ingredienti.map((r) => ({ ingrediente: r.ingrediente, famiglia: "x", categoria: "Pasta, riso e pane" as const, glutine: false, lattosio: false, carnePesce: false, origineAnimale: false }));
    expect(problemiVariante({ ricetta: ricetta(), classificazione, modifiche: "" })).toEqual(["sintesi delle modifiche mancante"]);
    expect(problemiVariante({ ricetta: ricetta(), classificazione: [], modifiche: "ok" })).toHaveLength(ricetta().ingredienti.length);
  });
});

describe("sostituzioni (fase 8)", () => {
  const alt = (ingrediente: string, dose = "150 g", nota = "ok") => ({ ingrediente, dose, nota });
  it("2 o 3 alternative complete e diverse dall'ingrediente che manca", () => {
    expect(problemiSostituzioni({ alternative: [alt("pancetta"), alt("speck")] }, "guanciale")).toEqual([]);
    expect(problemiSostituzioni({ alternative: [alt("pancetta")] }, "guanciale")).toEqual(["servono 2 o 3 alternative, ricevute 1"]);
    expect(problemiSostituzioni({ alternative: [alt("Guanciale"), alt("speck", "", "")] }, "guanciale")).toEqual([
      "alternativa 1: è lo stesso ingrediente che manca",
      "alternativa 2: dose mancante",
      "alternativa 2: nota mancante",
    ]);
  });
});

describe("classificazione delle ricette esistenti (fase 9)", () => {
  const voce = (id: number) => ({ id, difficolta: "facile" as const, attrezzatura: [] });
  it("una risposta per ogni ricetta inviata, nessuna in più", () => {
    expect(problemiClassificazioneRicette({ ricette: [voce(1), voce(2)] }, [1, 2])).toEqual([]);
    expect(problemiClassificazioneRicette({ ricette: [voce(1), voce(1), voce(9)] }, [1, 2])).toEqual(["ricetta 1 ripetuta", "manca la ricetta 2", "ricetta 9 non richiesta"]);
  });
});

describe("ingredienti a parole", () => {
  it("una risposta per pezzo, solo nomi dell'elenco (o null)", () => {
    const nomi = new Set(["stracchino", "cavolo nero"]);
    expect(problemiIngredientiRiconosciuti({ voci: [{ testo: "stracchino avanzato", ingrediente: "Stracchino" }, { testo: "boh", ingrediente: null }] }, ["stracchino avanzato", "boh"], nomi)).toEqual([]);
    expect(problemiIngredientiRiconosciuti({ voci: [{ testo: "cavolo", ingrediente: "verza" }] }, ["cavolo", "boh"], nomi)).toEqual([
      "manca la risposta per «boh»",
      "«verza» non è nell'elenco: usa un nome dell'elenco o null",
    ]);
  });
});
