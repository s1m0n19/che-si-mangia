// Esegue la prova IA via API su entrambi i fornitori (fase-0b §6).
// Uso: npx tsx scripts/prova-ia/esegui-prova.ts
// Le risposte vanno in scripts/prova-ia/risultati/ (escluso da git); rilanciando,
// le prove già riuscite vengono saltate.
import { randomInt } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const CARTELLA = "scripts/prova-ia/risultati";
const PARALLELE_PER_FORNITORE = 4;

interface Esito {
  id: string;
  fornitore: string;
  modello?: string;
  tentativi?: number;
  costoUsd?: number;
  durataMs: number;
  dati?: unknown;
  errore?: { messaggio: string; problemi?: string[] };
}

async function main() {
  const ai = await import("../../src/ai");
  const { CLASSICI, CONTESTO, IDEE, VARIANTI } = await import("./materiale/generazione");
  const { STRUTTURAZIONE } = await import("./materiale/strutturazione");
  type NomeFornitore = "openai" | "anthropic";
  const FORNITORI: NomeFornitore[] = ["openai", "anthropic"];

  mkdirSync(CARTELLA, { recursive: true });
  const file = (f: string, id: string) => `${CARTELLA}/${f}-${id}.json`;
  const leggi = (f: string, id: string): Esito | null =>
    existsSync(file(f, id)) ? (JSON.parse(readFileSync(file(f, id), "utf8")) as Esito) : null;

  /** Esegue una prova (se non già riuscita) e ne salva l'esito. */
  async function prova(fornitore: NomeFornitore, id: string, fn: () => Promise<{ dati: unknown; modello: string; tentativi: number; costoUsd: number }>) {
    const precedente = leggi(fornitore, id);
    if (precedente && !precedente.errore) return precedente;
    const inizio = Date.now();
    let esito: Esito;
    try {
      const r = await fn();
      esito = { id, fornitore, modello: r.modello, tentativi: r.tentativi, costoUsd: r.costoUsd, durataMs: Date.now() - inizio, dati: r.dati };
    } catch (e) {
      const err = e as Error & { problemi?: string[] };
      esito = { id, fornitore, durataMs: Date.now() - inizio, errore: { messaggio: err.message, problemi: err.problemi } };
    }
    writeFileSync(file(fornitore, id), JSON.stringify(esito, null, 2));
    const stato = esito.errore ? `ERRORE ${esito.errore.messaggio}` : `ok · ${esito.tentativi} tent. · ${(esito.durataMs / 1000).toFixed(0)} s · ${esito.costoUsd?.toFixed(4)} $`;
    console.log(`${fornitore.padEnd(9)} ${id.padEnd(4)} ${stato}`);
    return esito;
  }

  /** Esegue le funzioni con al massimo `n` in parallelo. */
  async function aGruppi(lavori: (() => Promise<unknown>)[], n: number) {
    const coda = [...lavori];
    await Promise.all(Array.from({ length: n }, async () => {
      while (coda.length) await coda.shift()!();
    }));
  }

  async function perFornitore(f: NomeFornitore) {
    const o = { fornitore: f };
    const lavori: (() => Promise<unknown>)[] = [
      ...STRUTTURAZIONE.map((s) => () => prova(f, s.id, () => ai.strutturaRicetta(s.testo, [], o))),
      ...CLASSICI.map((c) => () => prova(f, c.id, () => ai.generaRicetta(CONTESTO, c.filtri, c.piatto, [], o))),
      ...IDEE.map((i) => async () => {
        const idee = await prova(f, `${i.id}a`, () => ai.proponiIdee(CONTESTO, i.filtri, [], o));
        if (idee.errore) return;
        const prima = (idee.dati as { idee: { titolo: string; descrizione: string }[] }).idee[0];
        await prova(f, `${i.id}b`, () => ai.generaRicetta(CONTESTO, i.filtri, `${prima.titolo} — ${prima.descrizione}`, [], o));
      }),
      ...VARIANTI.filter((v) => v.ricetta).map((v) => () => prova(f, v.id, () => ai.creaVariante(CONTESTO, v.ricetta!, v.richiesta, [], o))),
    ];
    await aGruppi(lavori, PARALLELE_PER_FORNITORE);

    // V1 parte dalla carbonara scritta dallo stesso modello in C1 (kit, T8).
    const v1 = VARIANTI.find((v) => !v.ricetta)!;
    const c1 = leggi(f, "C1");
    if (c1 && !c1.errore) await prova(f, v1.id, () => ai.creaVariante(CONTESTO, c1.dati as never, v1.richiesta, [], o));
  }

  const inizio = Date.now();
  await Promise.all(FORNITORI.map(perFornitore));

  // Assegnazione X/Y casuale per ogni prova (fissata alla prima esecuzione).
  const fileMappa = `${CARTELLA}/mappatura-xy.json`;
  const mappa: Record<string, Record<"X" | "Y", NomeFornitore>> = existsSync(fileMappa) ? JSON.parse(readFileSync(fileMappa, "utf8")) : {};
  const ids = [
    ...STRUTTURAZIONE.map((s) => s.id),
    ...CLASSICI.map((c) => c.id),
    ...IDEE.flatMap((i) => [`${i.id}a`, `${i.id}b`]),
    ...VARIANTI.map((v) => v.id),
  ];
  for (const id of ids) {
    if (mappa[id]) continue;
    const xOpenai = randomInt(2) === 0;
    mappa[id] = xOpenai ? { X: "openai", Y: "anthropic" } : { X: "anthropic", Y: "openai" };
  }
  // Le due parti di una prova di idee (a: idee, b: ricetta) condividono la stessa lettera.
  for (const i of IDEE) mappa[`${i.id}b`] = mappa[`${i.id}a`];
  writeFileSync(fileMappa, JSON.stringify(mappa, null, 2));

  // Riepilogo
  let costo = 0;
  const errori: string[] = [];
  for (const f of FORNITORI) for (const id of ids) {
    const e = leggi(f, id);
    if (!e || e.errore) errori.push(`${f} ${id}`);
    else costo += e.costoUsd ?? 0;
  }
  console.log(`\nFatto in ${((Date.now() - inizio) / 60000).toFixed(1)} min · costo totale ${costo.toFixed(3)} $ · prove non riuscite: ${errori.length ? errori.join(", ") : "nessuna"}`);
}

main();
