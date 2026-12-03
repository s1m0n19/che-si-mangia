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
