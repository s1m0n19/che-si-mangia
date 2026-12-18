import { describe, expect, it } from "vitest";
import { aggiorna, avvia, azzera, durateNelTesto, etichettaDurata, formattaTempo, pausa, restante, riprendi, TIMER_SPENTO } from "./timer";

const T0 = 1_000_000;

describe("timer da cucina", () => {
  it("avvia, conta dal riferimento temporale e scade", () => {
    const s = avvia(TIMER_SPENTO, 5 * 60_000, 2, T0);
    expect(s).toEqual({ fase: "in-corso", durataMs: 300_000, fineIl: T0 + 300_000, passaggio: 2 });
    expect(restante(s, T0 + 61_500)).toBe(238_500);
    expect(formattaTempo(restante(s, T0 + 61_500))).toBe("03:59");
    expect(aggiorna(s, T0 + 299_999).fase).toBe("in-corso");
    expect(aggiorna(s, T0 + 300_000)).toEqual({ fase: "finito", durataMs: 300_000, passaggio: 2 });
  });

  it("niente doppi avvii, né durate nulle o troppo lunghe", () => {
    const s = avvia(TIMER_SPENTO, 60_000, null, T0);
    expect(avvia(s, 10_000, null, T0 + 5_000)).toBe(s);
    expect(avvia(TIMER_SPENTO, 400, null, T0)).toBe(TIMER_SPENTO);
    expect(avvia(TIMER_SPENTO, 200 * 60_000, null, T0)).toMatchObject({ durataMs: (99 * 60 + 59) * 1000 });
  });

  it("pausa e ripresa conservano il tempo rimasto, anche dopo una lunga pausa", () => {
    let s = avvia(TIMER_SPENTO, 120_000, 0, T0);
    s = pausa(s, T0 + 30_000);
    expect(s).toEqual({ fase: "in-pausa", durataMs: 120_000, restanteMs: 90_000, passaggio: 0 });
    expect(restante(s, T0 + 10 * 60_000)).toBe(90_000);
    s = riprendi(s, T0 + 10 * 60_000);
    expect(restante(s, T0 + 10 * 60_000 + 89_000)).toBe(1_000);
    expect(aggiorna(s, T0 + 10 * 60_000 + 90_000).fase).toBe("finito");
    expect(azzera()).toEqual(TIMER_SPENTO);
  });

  it("in secondo piano gli aggiornamenti rallentano, ma il tempo resta esatto", () => {
    const s = avvia(TIMER_SPENTO, 10 * 60_000, null, T0);
    // Nessun aggiornamento per 7 minuti (scheda nascosta): al ritorno il tempo è quello vero.
    expect(formattaTempo(restante(s, T0 + 7 * 60_000))).toBe("03:00");
    // Tornati dopo la scadenza: scaduto, non negativo.
    expect(restante(s, T0 + 20 * 60_000)).toBe(0);
    expect(aggiorna(s, T0 + 20 * 60_000).fase).toBe("finito");
  });

  it("una pausa chiesta dopo la scadenza dà «finito»", () => {
    expect(pausa(avvia(TIMER_SPENTO, 10_000, null, T0), T0 + 11_000).fase).toBe("finito");
  });
});

describe("durate scritte nei passaggi", () => {
  it("minuti, ore, intervalli e mezz'ora, senza doppioni", () => {
    expect(durateNelTesto("Cuoci per 20 minuti, poi lascia riposare 10 min.")).toEqual([1_200_000, 600_000]);
    expect(durateNelTesto("Cuoci 15–20 minuti a fuoco basso")).toEqual([900_000]);
    expect(durateNelTesto("Lascia lievitare 1 ora e mezza, poi un'ora in frigo")).toEqual([5_400_000, 3_600_000]);
    expect(durateNelTesto("Tosta il riso per 2 minuti e cuoci 18 minuti; sfuma, poi altri 2 minuti")).toEqual([120_000, 1_080_000]);
    expect(durateNelTesto("Forno a 180 °C, teglia da 24 cm")).toEqual([]);
    expect(durateNelTesto("Riposo di 30 secondi")).toEqual([30_000]);
  });

  it("etichette brevi", () => {
    expect(etichettaDurata(1_200_000)).toBe("20 min");
    expect(etichettaDurata(5_400_000)).toBe("1 h 30 min");
    expect(etichettaDurata(45_000)).toBe("45 s");
    expect(etichettaDurata(90_000)).toBe("1 min 30 s");
  });
});
