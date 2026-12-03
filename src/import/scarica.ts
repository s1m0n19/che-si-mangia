/**
 * Scaricamento sicuro di una pagina web (ARCHITETTURA §4.4). Solo lato server.
 * - solo indirizzi pubblici: l'host viene risolto e rifiutato se porta a un indirizzo interno;
 * - reindirizzamenti seguiti a mano (massimo 5), ricontrollando ogni salto;
 * - limiti di tempo (10 s) e dimensione (3 MB), solo pagine HTML.
 */
import "server-only";
import { lookup } from "node:dns/promises";
import { controllaIndirizzo, indirizzoIp, ipPrivato } from "./indirizzi";

const TEMPO_MS = 10_000;
const DIMENSIONE_MASSIMA = 3 * 1024 * 1024;
const REINDIRIZZAMENTI = 5;

export class ErroreScaricamento extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErroreScaricamento";
  }
}

async function controllaHost(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const indirizzi = indirizzoIp(url.hostname) ? [host] : (await lookup(host, { all: true }).catch(() => [])).map((a) => a.address);
  if (!indirizzi.length) throw new ErroreScaricamento("Non trovo questo sito: controlla l'indirizzo.");
  if (indirizzi.some(ipPrivato)) throw new ErroreScaricamento("Si possono leggere solo pagine pubbliche su internet.");
}

async function leggiCorpo(r: Response): Promise<string> {
  const lettore = r.body?.getReader();
  if (!lettore) return "";
  const pezzi: Uint8Array[] = [];
  let totale = 0;
  for (;;) {
    const { done, value } = await lettore.read();
    if (done) break;
    totale += value.byteLength;
    if (totale > DIMENSIONE_MASSIMA) {
      await lettore.cancel();
      throw new ErroreScaricamento("La pagina è troppo grande per essere letta.");
    }
    pezzi.push(value);
  }
  const tutto = new Uint8Array(totale);
  let i = 0;
  for (const p of pezzi) {
    tutto.set(p, i);
    i += p.byteLength;
  }
  const charset = r.headers.get("content-type")?.match(/charset=([\w-]+)/i)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(charset).decode(tutto);
  } catch {
    return new TextDecoder("utf-8").decode(tutto);
  }
}

/** Scarica l'HTML di una pagina pubblica; restituisce anche l'indirizzo finale dopo i reindirizzamenti. */
export async function scaricaPagina(indirizzo: string): Promise<{ url: URL; html: string }> {
  const iniziale = controllaIndirizzo(indirizzo);
  if (!iniziale.ok) throw new ErroreScaricamento(iniziale.problema);
  let url = iniziale.url;
  const segnale = AbortSignal.timeout(TEMPO_MS);

  for (let salti = 0; salti <= REINDIRIZZAMENTI; salti++) {
    await controllaHost(url);
    let r: Response;
    try {
      r = await fetch(url, {
        redirect: "manual",
        signal: segnale,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; ChesimangiaBot/1.0; ricettario personale)",
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "accept-language": "it-IT,it;q=0.9,en;q=0.6",
        },
      });
    } catch (e) {
      throw new ErroreScaricamento(
        (e as Error).name === "TimeoutError" ? "Il sito non ha risposto entro 10 secondi. Riprova tra poco." : "Non riesco a raggiungere questo sito. Riprova tra poco.",
      );
    }
    if (r.status >= 300 && r.status < 400) {
      const dove = r.headers.get("location");
      if (!dove) throw new ErroreScaricamento("Il sito rimanda a un indirizzo non valido.");
      const prossimo = controllaIndirizzo(new URL(dove, url).href);
      if (!prossimo.ok) throw new ErroreScaricamento(prossimo.problema);
      url = prossimo.url;
      continue;
    }
    if (r.status === 401 || r.status === 403) throw new ErroreScaricamento("Il sito non permette di leggere questa pagina dall'esterno.");
    if (r.status === 404 || r.status === 410) throw new ErroreScaricamento("La pagina non esiste più: controlla l'indirizzo.");
    if (!r.ok) throw new ErroreScaricamento(`Il sito ha risposto con un errore (${r.status}). Riprova tra poco.`);
    const tipo = r.headers.get("content-type") ?? "";
    if (tipo && !/text\/html|application\/xhtml/i.test(tipo)) throw new ErroreScaricamento("Questo indirizzo non porta a una pagina web (forse è un file o un'immagine).");
    return { url, html: await leggiCorpo(r) };
  }
  throw new ErroreScaricamento("Il sito rimanda troppe volte ad altri indirizzi.");
}
