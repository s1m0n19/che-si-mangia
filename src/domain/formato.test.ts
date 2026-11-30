import { describe, expect, it } from "vitest";
import { formattaMinuti, formattaPersone, formattaQuantita } from "./formato";

const q = (quantita: number | null, unita: Parameters<typeof formattaQuantita>[0]["unita"], quantitaTesto: string | null = null) =>
  formattaQuantita({ quantita, unita, quantitaTesto });

describe("formattaQuantita", () => {
  it("scrive numero e unità, con la virgola italiana", () => {
    expect(q(500, "g")).toBe("500 g");
    expect(q(1.5, "ml")).toBe("1,5 ml");
    expect(q(0.333, "cucchiaino")).toBe("0,33 cucchiaino");
  });

  it("volge al plurale le unità con nome", () => {
    expect(q(2, "cucchiaio")).toBe("2 cucchiai");
    expect(q(1, "spicchio")).toBe("1 spicchio");
    expect(q(3, "foglia")).toBe("3 foglie");
  });

  it("per i pezzi scrive solo il numero", () => {
    expect(q(2, "pezzo")).toBe("2");
  });

  it("la quantità a parole resta com'è", () => {
    expect(q(null, null, "q.b.")).toBe("q.b.");
  });
});

describe("tempi e persone", () => {
  it("formatta minuti e persone", () => {
    expect(formattaMinuti(40)).toBe("40 min");
    expect(formattaMinuti(null)).toBeNull();
    expect(formattaPersone(1)).toBe("1 persona");
    expect(formattaPersone(4)).toBe("4 persone");
  });
});
