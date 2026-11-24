import { describe, expect, it } from "vitest";
import { emailAutorizzata } from "./autorizzazione";

describe("emailAutorizzata (CA-16)", () => {
  it("ammette l'indirizzo configurato, anche con maiuscole o spazi", () => {
    expect(emailAutorizzata("Mario.Rossi@Gmail.com ", "mario.rossi@gmail.com")).toBe(true);
  });

  it("rifiuta qualunque altro indirizzo", () => {
    expect(emailAutorizzata("altro@gmail.com", "mario.rossi@gmail.com")).toBe(false);
    expect(emailAutorizzata("mario.rossi@gmail.com.evil.it", "mario.rossi@gmail.com")).toBe(false);
  });

  it("rifiuta tutti se l'indirizzo autorizzato non è configurato", () => {
    expect(emailAutorizzata("mario.rossi@gmail.com", "")).toBe(false);
    expect(emailAutorizzata("", undefined)).toBe(false);
    expect(emailAutorizzata(undefined, undefined)).toBe(false);
  });
});
