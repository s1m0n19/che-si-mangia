import { describe, expect, it } from "vitest";
import { TETTO } from "./config";
import { controllaTetto, statoDaSpesa } from "./tetto";
import { ErroreIA } from "./tipi";

describe("controllo del tetto prima delle chiamate", () => {
  const usdPerTetto = TETTO.tettoEur / TETTO.cambioEurPerUsd;

  it("lascia passare sotto il tetto (anche in fascia di avviso)", () => {
    expect(() => controllaTetto(0)).not.toThrow();
    expect(statoDaSpesa(usdPerTetto * 0.85).livello).toBe("avviso");
    expect(() => controllaTetto(usdPerTetto * 0.85)).not.toThrow();
  });

  it("blocca con un errore riconoscibile quando il tetto è raggiunto", () => {
    try {
      controllaTetto(usdPerTetto);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ErroreIA);
      expect((e as ErroreIA).motivo).toBe("tetto_raggiunto");
    }
  });
});

describe("tetto dalle impostazioni [D99]", () => {
  it("usa il tetto indicato al posto di quello predefinito", () => {
    const usd = 2.01 / TETTO.cambioEurPerUsd; // poco più di 2 €
    expect(statoDaSpesa(usd, 3).livello).toBe("ok");
    expect(statoDaSpesa(usd, 2).livello).toBe("bloccato");
    expect(() => controllaTetto(0, 0)).toThrow(ErroreIA); // tetto a zero: IA spenta
  });
});
