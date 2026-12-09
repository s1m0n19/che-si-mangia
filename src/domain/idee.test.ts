import { describe, expect, it } from "vitest";
import { avvisoScadenza, contaIdeeRecenti, descriviRichiesta, etichettaGiorno, ideeDaEvitare, MASSIMO_DA_EVITARE, scaduta, vociRecenti, type ParametriIdee, type RicettaGenerata } from "./idee";
import type { Idea } from "./ricetta";

const idea = (titolo: string): Idea => ({ titolo, descrizione: "x", portata: "primo", tempoTotaleMin: 30 });
const generata = (salvataCome: number | null = null) => ({ salvataCome }) as RicettaGenerata;

const parametri = (f: Partial<ParametriIdee["filtri"]> = {}): ParametriIdee => ({
  contesto: { baseFissa: [], stile: "" },
  filtri: { ingredienti: [], persone: 4, restrizioni: [], esclusioni: [], tempoMaxMin: null, portata: null, richiestaLibera: null, ...f },
  evita: [],
});

describe("Altre idee [RF-36, D69]", () => {
  it("aggiunge le idee viste a quelle già evitate, senza doppioni", () => {
    expect(ideeDaEvitare(["Flan di zucchine"], [idea("flan di zucchine"), idea("Frittata al forno")])).toEqual(["Flan di zucchine", "Frittata al forno"]);
  });

  it("tiene solo gli ultimi titoli", () => {
    const tante = Array.from({ length: 40 }, (_, i) => `Idea ${i}`);
    const r = ideeDaEvitare(tante, [idea("Nuova")]);
    expect(r).toHaveLength(MASSIMO_DA_EVITARE);
    expect(r.at(-1)).toBe("Nuova");
  });
});

describe("Idee recenti per 7 giorni [RF-33, D56, CA-10]", () => {
  const creata = new Date("2026-12-07T19:00:00Z"); // lunedì sera a Roma

  it("descrive la richiesta con ingredienti, filtri e richiesta libera", () => {
    expect(descriviRichiesta(parametri({ ingredienti: ["zucchine", "ricotta"], restrizioni: ["glutine"], richiestaLibera: "qualcosa di leggero" }))).toBe(
      "zucchine, ricotta · senza glutine · «qualcosa di leggero»",
    );
    expect(descriviRichiesta(parametri({ tempoMaxMin: 30, portata: "primo", esclusioni: ["aglio"] }))).toBe("senza aglio · entro 30 min · primo");
    expect(descriviRichiesta(parametri())).toBe("senza ingredienti");
  });

  it("etichetta il giorno nel fuso di Roma", () => {
    expect(etichettaGiorno(creata, new Date("2026-12-07T22:30:00Z"))).toBe("Oggi");
    expect(etichettaGiorno(creata, new Date("2026-12-08T09:00:00Z"))).toBe("Ieri");
    expect(etichettaGiorno(creata, new Date("2026-12-10T09:00:00Z"))).toBe("Lunedì");
    // Domenica alle 23:30 a Roma (22:30 UTC): il giorno resta domenica.
    expect(etichettaGiorno(new Date("2026-12-06T22:30:00Z"), new Date("2026-12-10T09:00:00Z"))).toBe("Domenica");
  });

  it("scade dopo 7 giorni, con l'avviso negli ultimi 2", () => {
    expect(scaduta(creata, new Date("2026-12-14T18:59:00Z"))).toBe(false);
    expect(scaduta(creata, new Date("2026-12-14T19:00:00Z"))).toBe(true);
    expect(avvisoScadenza(creata, new Date("2026-12-10T19:00:00Z"))).toBeNull();
    expect(avvisoScadenza(creata, new Date("2026-12-12T20:00:00Z"))).toBe("Scade tra 2 giorni");
    expect(avvisoScadenza(creata, new Date("2026-12-14T08:00:00Z"))).toBe("Scade entro 24 ore");
  });

  it("le ricette salvate escono, quelle pronte vanno prima", () => {
    const r = { idee: [idea("A"), idea("B"), idea("C"), idea("D")], ricette: { "1": generata(), "2": generata(42) } };
    expect(vociRecenti(r).map((v) => [v.idea.titolo, v.pronta])).toEqual([
      ["B", true],
      ["A", false],
      ["D", false],
    ]);
    expect(contaIdeeRecenti([{ ...r, creataIl: creata }, { ...r, creataIl: new Date("2026-11-01") }], new Date("2026-12-09T10:00:00Z"))).toBe(3);
  });
});
