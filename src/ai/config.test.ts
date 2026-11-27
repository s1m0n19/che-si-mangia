import { describe, expect, it, vi } from "vitest";
import { fornitorePredefinito, modelloDi, prezziDi } from "./config";

describe("scelta di fornitore e modello (D88)", () => {
  it("usa OpenAI con gpt-6.2-sol se non è configurato nulla", () => {
    expect(fornitorePredefinito({})).toBe("openai");
    expect(modelloDi("openai", {})).toBe("gpt-6.2-sol");
    expect(modelloDi("anthropic", {})).toBe("claude-sonnet-5-5");
  });

  it("cambia fornitore e modello con le variabili d'ambiente", () => {
    const env = { AI_FORNITORE: "anthropic", AI_MODELLO: "claude-opus-5-5" };
    expect(fornitorePredefinito(env)).toBe("anthropic");
    expect(modelloDi("anthropic", env)).toBe("claude-opus-5-5");
    // Il modello scelto vale solo per il suo fornitore.
    expect(modelloDi("openai", env)).toBe("gpt-6.2-sol");
  });

  it("ignora un modello sconosciuto e torna al predefinito", () => {
    const avviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(modelloDi("openai", { AI_MODELLO: "gpt-inesistente" })).toBe("gpt-6.2-sol");
    expect(avviso).toHaveBeenCalledOnce();
    avviso.mockRestore();
  });

  it("conosce i prezzi di ogni modello selezionabile", () => {
    expect(prezziDi("gpt-6.2-sol")).toMatchObject({ ingresso: 2, uscita: 10 });
    expect(prezziDi("modello-sconosciuto")).toBeUndefined();
  });
});
