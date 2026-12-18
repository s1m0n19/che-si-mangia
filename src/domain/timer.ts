/**
 * Timer da cucina della modalità cucina. Logica pura, con test: lo stato conserva l'istante di
 * fine (non un contatore che scende), così il tempo rimasto è sempre esatto anche se il browser
 * rallenta gli aggiornamenti o la pagina resta in secondo piano.
 */

/** Da 1 secondo a 99 minuti e 59 secondi. */
export const DURATA_MASSIMA_MS = (99 * 60 + 59) * 1000;

export type StatoTimer =
  | { fase: "spento" }
  | { fase: "in-corso"; durataMs: number; fineIl: number; passaggio: number | null }
  | { fase: "in-pausa"; durataMs: number; restanteMs: number; passaggio: number | null }
  | { fase: "finito"; durataMs: number; passaggio: number | null };

export const TIMER_SPENTO: StatoTimer = { fase: "spento" };

const limita = (ms: number) => Math.min(DURATA_MASSIMA_MS, Math.max(0, Math.round(ms)));

/** Avvia un timer nuovo; uno già in corso non si riavvia per errore (niente doppi avvii). */
export function avvia(s: StatoTimer, durataMs: number, passaggio: number | null, adesso: number): StatoTimer {
  if (s.fase === "in-corso") return s;
  const durata = limita(durataMs);
  if (durata < 1000) return s;
  return { fase: "in-corso", durataMs: durata, fineIl: adesso + durata, passaggio };
}

export function pausa(s: StatoTimer, adesso: number): StatoTimer {
  if (s.fase !== "in-corso") return s;
  const restanteMs = s.fineIl - adesso;
  if (restanteMs <= 0) return { fase: "finito", durataMs: s.durataMs, passaggio: s.passaggio };
  return { fase: "in-pausa", durataMs: s.durataMs, restanteMs, passaggio: s.passaggio };
}

export function riprendi(s: StatoTimer, adesso: number): StatoTimer {
  if (s.fase !== "in-pausa") return s;
  return { fase: "in-corso", durataMs: s.durataMs, fineIl: adesso + s.restanteMs, passaggio: s.passaggio };
}

export const azzera = (): StatoTimer => TIMER_SPENTO;

/** Tempo rimasto in millisecondi (0 se finito o spento). */
export function restante(s: StatoTimer, adesso: number): number {
  if (s.fase === "in-corso") return Math.max(0, s.fineIl - adesso);
  if (s.fase === "in-pausa") return s.restanteMs;
  return 0;
}

/** Passa a "finito" quando l'istante di fine è passato, anche di molto (pagina in secondo piano). */
export function aggiorna(s: StatoTimer, adesso: number): StatoTimer {
  return s.fase === "in-corso" && adesso >= s.fineIl ? { fase: "finito", durataMs: s.durataMs, passaggio: s.passaggio } : s;
}

/** "12:05"; i secondi si arrotondano per eccesso, così lo zero compare solo allo scadere. */
export function formattaTempo(ms: number): string {
  const secondi = Math.ceil(Math.max(0, ms) / 1000);
  return `${String(Math.floor(secondi / 60)).padStart(2, "0")}:${String(secondi % 60).padStart(2, "0")}`;
}

/**
 * Durate scritte nel testo di un passaggio ("cuoci per 20 minuti", "1 ora e mezza", "15–20 min"),
 * da proporre come scelta rapida: mai avviate da sole. Per un intervallo vale il valore più basso,
 * così si controlla presto. Senza doppioni, nell'ordine in cui compaiono.
 */
export function durateNelTesto(testo: string): number[] {
  const durate: number[] = [];
  const t = testo.toLocaleLowerCase("it").replace(/un'ora/g, "1 ora").replace(/mezz'ora/g, "30 minuti");
  const re = /(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?\s*(ore|ora|h|minuti|minuto|min|secondi|secondo|sec)\b(\s+e\s+mezz[ao])?/g;
  for (const m of t.matchAll(re)) {
    const n = Number(m[1].replace(",", "."));
    const unita = m[2];
    let secondi = unita.startsWith("or") || unita === "h" ? n * 3600 : unita.startsWith("min") ? n * 60 : n;
    if (m[3]) secondi += unita.startsWith("or") || unita === "h" ? 1800 : 30;
    const ms = Math.round(secondi) * 1000;
    if (ms >= 1000 && ms <= DURATA_MASSIMA_MS && !durate.includes(ms)) durate.push(ms);
  }
  return durate;
}

/** "20 min", "1 h 30 min", "45 s": etichetta breve di una durata proposta. */
export function etichettaDurata(ms: number): string {
  const s = Math.round(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (!h && !m) return `${sec} s`;
  return [h ? `${h} h` : null, m ? `${m} min` : null, sec ? `${sec} s` : null].filter(Boolean).join(" ");
}
