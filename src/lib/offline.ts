/**
 * Consultazione offline (fase 10), lato browser: copia dei dati nella Cache Storage, pagina offline e
 * suoi file statici in cache, coda delle spunte fatte senza rete. Le regole stanno in domain/offline.ts.
 */
import { accoda, CACHE_COPIA, copiaDaAggiornare, daInviare, INDIRIZZO_COPIA, type CopiaOffline, type SpuntaInCoda } from "@/domain/offline";

const CHIAVE_CODA = "che-si-mangia:spunte-in-coda";
const CHIAVE_META = "che-si-mangia:copia-offline";
const PAGINA_OFFLINE = "/offline";

const conCache = () => typeof window !== "undefined" && "caches" in window;

export async function leggiCopia(): Promise<CopiaOffline | null> {
  if (!conCache()) return null;
  try {
    const r = await (await caches.open(CACHE_COPIA)).match(INDIRIZZO_COPIA);
    return r ? ((await r.json()) as CopiaOffline) : null;
  } catch {
    return null;
  }
}

/** Data dell'ultima copia, letta in modo sincrono per la barra "Senza rete". */
export function dataCopia(): string | null {
  try {
    return (JSON.parse(localStorage.getItem(CHIAVE_META) ?? "null") as { aggiornataIl: string } | null)?.aggiornataIl ?? null;
  } catch {
    return null;
  }
}

/** File statici della pagina (script, fogli di stile, caratteri) da tenere in cache con lei. */
function fileStatici(testo: string): string[] {
  return [...new Set([...testo.matchAll(/\/_next\/static\/[^"'()\s\\]+/g)].map((m) => m[0]))];
}

/** Mette in cache la pagina offline e i suoi file (anche i caratteri citati nei fogli di stile). */
export async function salvaPaginaOffline(cache: Cache): Promise<void> {
  const r = await fetch(PAGINA_OFFLINE, { cache: "no-store" });
  if (!r.ok || r.redirected) return;
  const html = await r.clone().text();
  await cache.put(PAGINA_OFFLINE, r);
  const file = fileStatici(html);
  for (const css of file.filter((f) => f.endsWith(".css"))) {
    const testo = await fetch(css).then((x) => (x.ok ? x.text() : ""), () => "");
    file.push(...fileStatici(testo));
  }
  for (const f of new Set(file)) if (!(await caches.match(f))) await cache.add(f).catch(() => {});
}

/** Aggiorna copia e pagina offline se servono (al massimo ogni pochi minuti). Silenziosa se fallisce. */
export async function aggiornaCopia(forza = false): Promise<void> {
  if (!conCache() || !navigator.onLine) return;
  const ultima = dataCopia();
  if (!forza && !copiaDaAggiornare(ultima ? { versione: 1, aggiornataIl: ultima } : null, new Date())) return;
  try {
    const r = await fetch(INDIRIZZO_COPIA, { cache: "no-store" });
    if (!r.ok || r.redirected || !r.headers.get("Content-Type")?.includes("application/json")) return;
    const copia = (await r.clone().json()) as CopiaOffline;
    const cache = await caches.open(CACHE_COPIA);
    await cache.put(INDIRIZZO_COPIA, r);
    localStorage.setItem(CHIAVE_META, JSON.stringify({ aggiornataIl: copia.aggiornataIl }));
    await salvaPaginaOffline(cache);
  } catch {
    // Senza copia nuova resta quella di prima.
  }
}

export function codaSpunte(): SpuntaInCoda[] {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE_CODA) ?? "[]") as SpuntaInCoda[];
  } catch {
    return [];
  }
}

export function aggiungiAllaCoda(s: SpuntaInCoda): void {
  try {
    localStorage.setItem(CHIAVE_CODA, JSON.stringify(accoda(codaSpunte(), s)));
  } catch {}
}

let inInvio = false;

/**
 * Invia le spunte in coda, nell'ordine; quelle che non partono restano per la prossima volta.
 * `invia` riceve una spunta e dice se il server l'ha salvata.
 */
export async function inviaCoda(invia: (s: SpuntaInCoda) => Promise<boolean>): Promise<number> {
  if (inInvio || !navigator.onLine) return 0;
  inInvio = true;
  let inviate = 0;
  try {
    const coda = daInviare(codaSpunte(), new Date());
    const restano: SpuntaInCoda[] = [];
    for (const s of coda) {
      const ok = restano.length === 0 && (await invia(s).catch(() => false));
      if (ok) inviate++;
      else restano.push(s);
    }
    localStorage.setItem(CHIAVE_CODA, JSON.stringify(restano));
  } catch {
  } finally {
    inInvio = false;
  }
  return inviate;
}
