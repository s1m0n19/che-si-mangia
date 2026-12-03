/**
 * Tetto di spesa mensile dell'IA (SPEC §13.2, D27, D53, D59, D93): avviso all'80%, blocco al 100%.
 * Il mese è quello di Roma, come il giorno della modalità cucina.
 */
import { FUSO_ORARIO } from "./cucina";

export type LivelloTetto = "ok" | "avviso" | "bloccato";

export interface StatoTetto {
  spesaEur: number;
  tettoEur: number;
  /** Quota usata, da 0 in su (può superare 1 di poco: l'ultima chiamata non si interrompe). */
  quota: number;
  livello: LivelloTetto;
}

/** Scarto in minuti tra l'ora di `fuso` e UTC in un dato istante (+60 d'inverno a Roma, +120 d'estate). */
function scartoMinuti(istante: Date, fuso: string): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: fuso, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
      .formatToParts(istante)
      .map((x) => [x.type, Number(x.value)]),
  ) as Record<string, number>;
  return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Date.UTC(istante.getUTCFullYear(), istante.getUTCMonth(), istante.getUTCDate(), istante.getUTCHours(), istante.getUTCMinutes())) / 60_000;
}

/** Anno e mese (1–12) di un istante nel fuso indicato. */
function annoMese(istante: Date, fuso: string): { anno: number; mese: number } {
  const [anno, mese] = new Intl.DateTimeFormat("sv-SE", { timeZone: fuso, year: "numeric", month: "2-digit" }).format(istante).split("-").map(Number);
  return { anno, mese };
}

/** Istante della mezzanotte del primo giorno di un mese, nel fuso indicato. */
function mezzanottePrimo(anno: number, mese: number, fuso: string): Date {
  const comeUtc = new Date(Date.UTC(anno, mese - 1, 1));
  return new Date(comeUtc.getTime() - scartoMinuti(comeUtc, fuso) * 60_000);
}

/** Inizio del mese in corso (fuso di Roma): da qui si somma la spesa. */
export function inizioMese(istante: Date, fuso = FUSO_ORARIO): Date {
  const { anno, mese } = annoMese(istante, fuso);
  return mezzanottePrimo(anno, mese, fuso);
}

/** Inizio del mese successivo: quando il blocco si toglie da solo. */
export function inizioMeseProssimo(istante: Date, fuso = FUSO_ORARIO): Date {
  const { anno, mese } = annoMese(istante, fuso);
  return mese === 12 ? mezzanottePrimo(anno + 1, 1, fuso) : mezzanottePrimo(anno, mese + 1, fuso);
}

const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

/** "il 1° gennaio": quando l'IA torna disponibile dopo il blocco. */
export function quandoRiapre(istante: Date, fuso = FUSO_ORARIO): string {
  const { mese } = annoMese(inizioMeseProssimo(istante, fuso), fuso);
  return `il 1° ${MESI[mese - 1]}`;
}

export function statoTetto(spesaUsd: number, c: { tettoEur: number; cambioEurPerUsd: number; sogliaAvviso: number }): StatoTetto {
  const spesaEur = Math.max(0, spesaUsd) * c.cambioEurPerUsd;
  const quota = c.tettoEur > 0 ? spesaEur / c.tettoEur : 1;
  return { spesaEur, tettoEur: c.tettoEur, quota, livello: quota >= 1 ? "bloccato" : quota >= c.sogliaAvviso ? "avviso" : "ok" };
}

/** "2,48 €" */
export function formattaEuro(n: number): string {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(n);
}
