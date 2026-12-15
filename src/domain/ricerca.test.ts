import { describe, expect, it } from "vitest";
import { cerca, RICHIESTA_VUOTA, type IngredienteRicerca, type Richiesta, type RicettaRicerca } from "./ricerca";

const no = { glutine: false, lattosio: false, carnePesce: false, origineAnimale: false };
const ing = (variantId: number, familyId: number, nome: string, generica: boolean, p: Partial<typeof no> = {}): IngredienteRicerca => ({
  variantId,
  familyId,
  nome,
  generica,
  proprieta: { ...no, ...p },
});

const I = {
  uova: ing(1, 1, "uova", true, { origineAnimale: true }),
  zucchine: ing(2, 2, "zucchine", true),
  olio: ing(3, 3, "olio", true),
  olioEvo: ing(4, 3, "olio extravergine", false),
  sale: ing(5, 5, "sale", true),
  prezzemolo: ing(6, 6, "prezzemolo", true),
  guanciale: ing(7, 7, "guanciale", true, { carnePesce: true, origineAnimale: true }),
  pecorino: ing(8, 8, "pecorino", true, { origineAnimale: true }),
  pomodoro: ing(9, 9, "pomodoro", true),
  pelati: ing(10, 9, "pelati", false),
  pomodorini: ing(11, 9, "pomodorini", false),
  pasta: ing(12, 12, "pasta", true, { glutine: true }),
  spaghetti: ing(13, 12, "spaghetti", false, { glutine: true }),
  pastaDiRiso: ing(14, 12, "pasta di riso", false, { glutine: false }),
  crostini: ing(15, 15, "crostini", true, { glutine: true }),
  aglio: ing(16, 16, "aglio", true),
  aglioInPolvere: ing(17, 16, "aglio in polvere", false),
  verdure: ing(18, 18, "verdure miste", true),
  basilico: ing(19, 19, "basilico", true),
};
const catalogo = new Map(Object.values(I).map((i) => [i.variantId, i]));

const ricetta = (id: number, titolo: string, righe: [IngredienteRicerca, boolean?][], p: Partial<RicettaRicerca> = {}): RicettaRicerca => ({
  id,
  titolo,
  portata: "primo",
  tempoTotaleMin: 30,
  preferito: false,
  difficolta: null,
  attrezzatura: [],
  apertaIl: null,
  righe: righe.map(([i, facoltativo]) => ({ variantId: i.variantId, facoltativo: !!facoltativo })),
  ...p,
});

const frittata = ricetta(1, "Frittata di zucchine", [[I.uova], [I.zucchine], [I.olio], [I.sale], [I.prezzemolo, true]], { portata: "piatto unico", tempoTotaleMin: 20 });
const carbonara = ricetta(2, "Carbonara di zucchine", [[I.spaghetti], [I.uova], [I.zucchine], [I.pecorino], [I.guanciale]], { tempoTotaleMin: 25 });
const tre = ricetta(3, "Tre mancanti", [[I.uova], [I.guanciale], [I.basilico], [I.pelati]]);
const sugo = ricetta(4, "Spaghetti al pomodoro", [[I.spaghetti], [I.pelati], [I.olio], [I.sale]]);
const sugoRiso = ricetta(5, "Pasta di riso al pomodoro", [[I.pastaDiRiso], [I.pomodoro], [I.olioEvo], [I.sale]]);
const zuppa = ricetta(6, "Zuppa di verdure", [[I.verdure], [I.olio], [I.sale], [I.crostini, true]], { tempoTotaleMin: 50 });
const aglioOlio = ricetta(7, "Aglio, olio e peperoncino", [[I.spaghetti], [I.aglio], [I.olio]]);
const conPolvere = ricetta(8, "Pollo con aglio in polvere", [[I.aglioInPolvere], [I.olio]]);

const base = [I.olio.variantId, I.sale.variantId];
const richiesta = (p: Partial<Richiesta>): Richiesta => ({ ...RICHIESTA_VUOTA, base, ...p });
const titoli = (e: ReturnType<typeof cerca>) => ({ fattibili: e.fattibili.map((r) => r.ricetta.titolo), manca: e.mancaQualcosa.map((r) => r.ricetta.titolo) });
const id = (...xs: IngredienteRicerca[]) => xs.map((x) => x.variantId);

describe("CA-01 fattibili subito", () => {
  it("la frittata è fattibile con uova e zucchine, base fissa olio e sale, anche senza il prezzemolo facoltativo", () => {
    const e = cerca([frittata], catalogo, richiesta({ dichiarati: id(I.uova, I.zucchine) }));
    expect(titoli(e).fattibili).toEqual(["Frittata di zucchine"]);
    expect(e.fattibili[0].mancanti).toEqual([]);
  });
});

describe("CA-02 manca qualcosa", () => {
  it("elenca il guanciale mancante; con 3 mancanti la ricetta non compare", () => {
    const e = cerca([carbonara, tre], catalogo, richiesta({ dichiarati: id(I.uova, I.zucchine, I.pecorino, I.spaghetti) }));
    expect(titoli(e)).toEqual({ fattibili: [], manca: ["Carbonara di zucchine"] });
    expect(e.mancaQualcosa[0].mancanti).toEqual([{ variantId: 7, nome: "guanciale", stasera: false }]);
  });
});

describe("CA-03 famiglie e varianti", () => {
  it("con i pomodorini i pelati sono coperti con l'avviso «variante diversa»", () => {
    const e = cerca([sugo], catalogo, richiesta({ dichiarati: id(I.spaghetti, I.pomodorini) }));
    expect(e.fattibili[0].variantiDiverse).toEqual([{ chiesto: "pelati", disponibile: "pomodorini" }]);
  });

  it("dichiarando la famiglia «pomodoro» i pelati sono coperti senza avviso", () => {
    const e = cerca([sugo], catalogo, richiesta({ dichiarati: id(I.spaghetti, I.pomodoro) }));
    expect(e.fattibili[0].variantiDiverse).toEqual([]);
  });

  it("D91: se la ricetta chiede la generica, qualsiasi variante la copre senza avviso", () => {
    const ricettaGenerica = ricetta(9, "Sugo semplice", [[I.pomodoro], [I.olio]]);
    const e = cerca([ricettaGenerica], catalogo, richiesta({ base: [I.olioEvo.variantId], dichiarati: id(I.pelati) }));
    expect(e.fattibili[0]).toMatchObject({ variantiDiverse: [], mancanti: [] });
  });

  it("una variante precisa non è coperta dalla generica di un'altra famiglia", () => {
    const e = cerca([sugoRiso], catalogo, richiesta({ dichiarati: id(I.spaghetti, I.pomodoro) }));
    // pasta di riso: c'è la famiglia pasta tramite gli spaghetti → variante diversa; olio extravergine: base ha olio generico → coperto
    expect(e.fattibili[0].variantiDiverse).toEqual([{ chiesto: "pasta di riso", disponibile: "spaghetti" }]);
  });
});

describe("CA-04 stasera manca", () => {
  it("le uova della base fissa che stasera mancano contano come mancanti, segnate come tali", () => {
    const r = richiesta({ base: [...base, I.uova.variantId], dichiarati: id(I.zucchine), staseraManca: id(I.uova) });
    const e = cerca([frittata], catalogo, r);
    expect(e.mancaQualcosa[0].mancanti).toEqual([{ variantId: 1, nome: "uova", stasera: true }]);
    expect(r.base).toContain(I.uova.variantId); // la base fissa resta com'era
    expect(titoli(cerca([frittata], catalogo, { ...r, staseraManca: [] })).fattibili).toEqual(["Frittata di zucchine"]);
  });
});

describe("CA-05 restrizione senza glutine", () => {
  it("mostra solo la ricetta con la pasta di riso", () => {
    const e = cerca([sugo, sugoRiso], catalogo, richiesta({ dichiarati: id(I.spaghetti, I.pastaDiRiso, I.pomodoro), restrizioni: ["glutine"] }));
    expect(titoli(e).fattibili).toEqual(["Pasta di riso al pomodoro"]);
  });
});

describe("CA-17 facoltativo con restrizione", () => {
  it("la zuppa resta, con i crostini da omettere", () => {
    const e = cerca([zuppa], catalogo, richiesta({ dichiarati: id(I.verdure), restrizioni: ["glutine"] }));
    expect(e.fattibili[0]).toMatchObject({ ometti: ["crostini"], mancanti: [] });
  });
});

describe("CA-19 esclusione per famiglia", () => {
  const tutto = richiesta({ dichiarati: id(I.spaghetti, I.aglio) });
  it("escludendo «aglio» spariscono le ricette con aglio fresco e con aglio in polvere", () => {
    const e = cerca([aglioOlio, conPolvere], catalogo, { ...tutto, esclusi: id(I.aglio) });
    expect(titoli(e)).toEqual({ fattibili: [], manca: [] });
  });
  it("escludendo «aglio in polvere» sparisce solo la seconda", () => {
    const e = cerca([aglioOlio, conPolvere], catalogo, { ...tutto, esclusi: id(I.aglioInPolvere) });
    expect([...titoli(e).fattibili, ...titoli(e).manca]).toEqual(["Aglio, olio e peperoncino"]);
  });
});

describe("filtri e ordinamento", () => {
  it("tempo massimo e portata; senza tempo indicato la ricetta esce se il filtro è attivo", () => {
    const senzaTempo = ricetta(10, "Senza tempo", [[I.uova]], { tempoTotaleMin: null });
    const d = { dichiarati: id(I.uova, I.zucchine, I.verdure) };
    expect(titoli(cerca([frittata, zuppa, senzaTempo], catalogo, richiesta({ ...d, tempoMax: 30 }))).fattibili).toEqual(["Frittata di zucchine"]);
    expect(titoli(cerca([frittata, zuppa], catalogo, richiesta({ ...d, portata: "primo" }))).fattibili).toEqual(["Zuppa di verdure"]);
  });

  it("vegetariano esclude il guanciale; vegano anche le uova", () => {
    const d = { dichiarati: id(I.uova, I.zucchine, I.pecorino, I.spaghetti, I.guanciale) };
    expect(titoli(cerca([frittata, carbonara], catalogo, richiesta({ ...d, restrizioni: ["vegetariano"] }))).fattibili).toEqual(["Frittata di zucchine"]);
    expect(titoli(cerca([frittata, carbonara], catalogo, richiesta({ ...d, restrizioni: ["vegano"] }))).fattibili).toEqual([]);
  });

  it("ordina per mancanti, poi preferite, poi tempo", () => {
    const a = ricetta(20, "Lenta", [[I.uova]], { tempoTotaleMin: 60 });
    const b = ricetta(21, "Veloce", [[I.uova]], { tempoTotaleMin: 10 });
    const c = ricetta(22, "Preferita lenta", [[I.uova]], { tempoTotaleMin: 90, preferito: true });
    expect(titoli(cerca([a, b, c], catalogo, richiesta({ dichiarati: id(I.uova) }))).fattibili).toEqual(["Preferita lenta", "Veloce", "Lenta"]);
  });
});
