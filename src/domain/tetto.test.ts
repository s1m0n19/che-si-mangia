import { describe, expect, it } from "vitest";
import { formattaEuro, inizioMese, inizioMeseProssimo, quandoRiapre, statoTetto } from "./tetto";

const c = { tettoEur: 3, cambioEurPerUsd: 0.9, sogliaAvviso: 0.8 };

describe("CA-14 tetto di spesa", () => {
  it("sotto l'80% è libero, dall'80% avvisa, al 100% blocca", () => {
    expect(statoTetto(1, c)).toMatchObject({ spesaEur: 0.9, livello: "ok" });
    expect(statoTetto(2.7, c).livello).toBe("avviso"); // 2,43 € = 81%
    expect(statoTetto(3.4, c).livello).toBe("bloccato"); // 3,06 €
    expect(statoTetto(0, c)).toMatchObject({ quota: 0, livello: "ok" });
  });

  it("con tetto a zero l'IA è bloccata", () => {
    expect(statoTetto(0, { ...c, tettoEur: 0 }).livello).toBe("bloccato");
  });
});

describe("mese di riferimento (fuso di Roma)", () => {
  it("il mese comincia alla mezzanotte di Roma del primo giorno", () => {
    // 1° dicembre 00:30 a Roma = 30 novembre 23:30 UTC: è già dicembre
    expect(inizioMese(new Date("2026-11-30T23:30:00Z")).toISOString()).toBe("2026-11-30T23:00:00.000Z");
    // d'estate Roma è a UTC+2
    expect(inizioMese(new Date("2026-07-15T10:00:00Z")).toISOString()).toBe("2026-06-30T22:00:00.000Z");
  });

  it("il blocco si toglie all'inizio del mese successivo, anche a fine anno", () => {
    expect(inizioMeseProssimo(new Date("2026-12-15T10:00:00Z")).toISOString()).toBe("2026-12-31T23:00:00.000Z");
    expect(quandoRiapre(new Date("2026-12-15T10:00:00Z"))).toBe("il 1° gennaio");
    expect(quandoRiapre(new Date("2026-03-10T10:00:00Z"))).toBe("il 1° aprile");
  });

  it("formatta gli euro all'italiana", () => {
    expect(formattaEuro(2.48).replace(/\s/g, " ")).toBe("2,48 €");
  });
});
