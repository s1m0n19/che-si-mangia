import { describe, expect, it } from "vitest";
import { proposteIngredientiNuovi } from "./proposte";
import type { ClassificazioneIngrediente, Ricetta, RigaIngrediente } from "./ricetta";
import { nomiRiconosciuti, type FamigliaPerRevisione, type VoceIngrediente } from "./suggerimenti";

const no = { glutine: false, lattosio: false, carnePesce: false, origineAnimale: false };
const famiglie: FamigliaPerRevisione[] = [
  { id: 1, nome: "pecorino", categoria: "Formaggi", proprieta: { ...no, origineAnimale: true } },
  { id: 2, nome: "pasta", categoria: "Pasta, riso e pane", proprieta: { ...no, glutine: true } },
  { id: 3, nome: "pomodoro", categoria: "Verdure e ortaggi", proprieta: no },
];
const voci: VoceIngrediente[] = [
  { id: 10, nome: "pecorino", famiglia: "pecorino", categoria: "Formaggi", usi: 2, sinonimi: [] },
  { id: 20, nome: "pasta", famiglia: "pasta", categoria: "Pasta, riso e pane", usi: 5, sinonimi: [] },
  { id: 21, nome: "paccheri", famiglia: "pasta", categoria: "Pasta, riso e pane", usi: 1, sinonimi: ["pacchero"] },
  { id: 30, nome: "passata di pomodoro", famiglia: "pomodoro", categoria: "Verdure e ortaggi", usi: 3, sinonimi: ["passata"] },
];

const riga = (ingrediente: string): RigaIngrediente => ({
  gruppo: null,
  ingrediente,
  quantita: 1,
  unita: "g",
  quantitaTesto: null,
  valoreOriginale: null,
  nota: null,
  facoltativo: false,
});
const cl = (ingrediente: string, famiglia: string, categoria: ClassificazioneIngrediente["categoria"], p: Partial<typeof no> = {}): ClassificazioneIngrediente => ({
  ingrediente,
  famiglia,
  categoria,
  ...no,
  ...p,
});

const ricetta = (nomi: string[]): Ricetta => ({
  titolo: "Paccheri con 'nduja",
  portata: "primo",
  tag: [],
  porzioni: 4,
  tempoPreparazioneMin: null,
  tempoCotturaMin: 20,
  difficolta: null,
  attrezzatura: [],
  ingredienti: nomi.map(riga),
  passaggi: ["Uno."],
  note: null,
});

const proposte = (nomi: string[], c: ClassificazioneIngrediente[]) =>
  proposteIngredientiNuovi(ricetta(nomi), c, nomiRiconosciuti(voci), famiglie, voci);

describe("proposte per gli ingredienti nuovi (D95)", () => {
  it("salta gli ingredienti già nell'elenco, anche scritti come sinonimi", () => {
    expect(proposte(["paccheri", "passata", "pecorino"], [])).toEqual([]);
  });

  it("collega la famiglia indicata dall'IA a quella esistente con lo stesso nome", () => {
    const [p] = proposte(["pecorino di fossa"], [cl("pecorino di fossa", "Pecorino", "Formaggi", { origineAnimale: true })]);
    expect(p).toEqual({ nome: "pecorino di fossa", famiglia: { tipo: "esistente", id: 1, nome: "pecorino", categoria: "Formaggi" }, proprieta: { ...no, origineAnimale: true } });
  });

  it("se l'IA indica una variante come famiglia, usa la famiglia di quella variante", () => {
    const [p] = proposte(["paccheri rigati"], [cl("paccheri rigati", "paccheri", "Pasta, riso e pane", { glutine: true })]);
    expect(p.famiglia).toMatchObject({ tipo: "esistente", id: 2 });
  });

  it("altrimenti cerca la famiglia nel nome dell'ingrediente, poi propone una famiglia nuova", () => {
    const [a, b] = proposte(["pomodoro giallo", "'nduja"], [cl("pomodoro giallo", "ortaggio", "Verdure e ortaggi"), cl("'nduja", "salume", "Carne e salumi", { carnePesce: true })]);
    expect(a.famiglia).toMatchObject({ tipo: "esistente", id: 3 });
    expect(b.famiglia).toEqual({ tipo: "nuova", categoria: "Carne e salumi" });
    expect(b.proprieta).toEqual({ ...no, carnePesce: true, origineAnimale: true }); // carne implica origine animale
  });

  it("una proposta sola per nome ripetuto; nessuna proposta se manca la classificazione", () => {
    expect(proposte(["'nduja", "'Nduja", "guanciale"], [cl("'nduja", "'nduja", "Carne e salumi")])).toHaveLength(1);
  });
});
