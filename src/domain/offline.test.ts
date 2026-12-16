import { describe, expect, it } from "vitest";
import { accoda, copiaDaAggiornare, daInviare, etaCopia, vistaDa, type SpuntaInCoda } from "./offline";

describe("vista offline dall'indirizzo (fase 10)", () => {
  it("ricette, cucina, lista, ricerca e home; il resto chiede la rete", () => {
    expect(vistaDa("/")).toEqual({ tipo: "home" });
    expect(vistaDa("/ricette")).toEqual({ tipo: "archivio" });
    expect(vistaDa("/ricette/12")).toEqual({ tipo: "ricetta", id: 12 });
    expect(vistaDa("/ricette/12/cucina/")).toEqual({ tipo: "cucina", id: 12 });
    expect(vistaDa("/spesa")).toEqual({ tipo: "spesa" });
    expect(vistaDa("/cosa-cucino")).toEqual({ tipo: "cosa-cucino" });
    expect(vistaDa("/ricette/12/modifica")).toEqual({ tipo: "non-disponibile", cosa: "Modificare una ricetta" });
    expect(vistaDa("/aggiungi/foto")).toEqual({ tipo: "non-disponibile", cosa: "Aggiungere una ricetta" });
    expect(vistaDa("/offline")).toEqual({ tipo: "home" });
  });
});

describe("copia sul dispositivo", () => {
  const adesso = new Date("2026-12-16T10:00:00Z"); // 11:00 a Roma

  it("dice quando è stata aggiornata", () => {
    expect(etaCopia("2026-12-16T08:05:00Z", adesso)).toBe("ricette aggiornate oggi alle 9:05");
    expect(etaCopia("2026-12-15T17:32:00Z", adesso)).toBe("ricette aggiornate ieri alle 18:32");
    expect(etaCopia("2026-12-12T17:32:00Z", adesso)).toBe("ricette aggiornate il 12 dicembre");
  });

  it("si riscarica se manca, se è di un'altra versione o dopo 5 minuti", () => {
    expect(copiaDaAggiornare(null, adesso)).toBe(true);
    expect(copiaDaAggiornare({ versione: 1, aggiornataIl: "2026-12-16T09:58:00Z" }, adesso)).toBe(false);
    expect(copiaDaAggiornare({ versione: 1, aggiornataIl: "2026-12-16T09:50:00Z" }, adesso)).toBe(true);
    expect(copiaDaAggiornare({ versione: 0 as 1, aggiornataIl: "2026-12-16T09:59:00Z" }, adesso)).toBe(true);
  });
});

describe("spunte fatte senza rete", () => {
  const cucina = (recipeId: number, passaggi: number[], giorno = "2026-12-16"): SpuntaInCoda => ({ tipo: "cucina", recipeId, giorno, persone: 4, ingredientiSpuntati: [], passaggiSpuntati: passaggi });

  it("per la stessa ricetta o voce vale l'ultima, nell'ordine", () => {
    let coda: SpuntaInCoda[] = [];
    coda = accoda(coda, cucina(1, [0]));
    coda = accoda(coda, { tipo: "spesa", id: 7, spuntata: true });
    coda = accoda(coda, cucina(1, [0, 1]));
    coda = accoda(coda, { tipo: "spesa", id: 7, spuntata: false });
    coda = accoda(coda, cucina(2, [0]));
    expect(coda).toEqual([cucina(1, [0, 1]), { tipo: "spesa", id: 7, spuntata: false }, cucina(2, [0])]);
  });

  it("le spunte di cucina di ieri non si inviano più", () => {
    const coda = [cucina(1, [0], "2026-12-15"), cucina(2, [0]), { tipo: "spesa" as const, id: 3, spuntata: true }];
    expect(daInviare(coda, new Date("2026-12-16T10:00:00Z"))).toEqual([cucina(2, [0]), { tipo: "spesa", id: 3, spuntata: true }]);
  });
});
