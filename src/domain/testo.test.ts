import { describe, expect, it } from "vitest";
import { normalizzaNome } from "./testo";

describe("normalizzaNome", () => {
  it("rende uguali nomi scritti in modo diverso", () => {
    expect(normalizzaNome("  Pecorino   Romano ")).toBe("pecorino romano");
    expect(normalizzaNome("Tiramisù")).toBe(normalizzaNome("tiramisu"));
  });

  it("uniforma gli apostrofi", () => {
    expect(normalizzaNome("Olio d’oliva")).toBe("olio d'oliva");
  });
});
