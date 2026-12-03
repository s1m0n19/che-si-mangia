/**
 * Lettura di una pagina HTML per l'import da link (ARCHITETTURA §4.4, D94): dati strutturati
 * schema.org/Recipe (JSON-LD), testo principale, descrizione per i social [D96]. Logica pura, con test.
 */

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type Oggetto = { [k: string]: Json };

const ENTITA: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", egrave: "è", eacute: "é", agrave: "à", ograve: "ò", ugrave: "ù", igrave: "ì", deg: "°", rsquo: "’", lsquo: "‘", hellip: "…", ndash: "–", mdash: "—", frac12: "½", frac14: "¼", frac34: "¾" };

/** Decodifica le entità HTML più comuni (nomi, decimali, esadecimali). */
export function decodificaEntita(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (tutto, e: string) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : tutto;
    }
    return ENTITA[e.toLowerCase()] ?? tutto;
  });
}

/** Testo di un frammento HTML: tag tolti, entità decodificate, spazi compattati. */
export function testoDaHtml(html: string): string {
  return decodificaEntita(html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "))
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();
}

function eRicetta(o: Oggetto): boolean {
  const t = o["@type"];
  return t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"));
}

function cercaRicetta(x: Json): Oggetto | null {
  if (Array.isArray(x)) {
    for (const y of x) {
      const r = cercaRicetta(y);
      if (r) return r;
    }
    return null;
  }
  if (x && typeof x === "object") {
    if (eRicetta(x)) return x;
    for (const k of ["@graph", "mainEntity", "mainEntityOfPage", "itemListElement"]) {
      if (k in x) {
        const r = cercaRicetta(x[k]);
        if (r) return r;
      }
    }
  }
  return null;
}

/** Il primo oggetto schema.org `Recipe` dei blocchi JSON-LD della pagina (anche dentro `@graph`). */
export function ricettaJsonLd(html: string): Oggetto | null {
  const blocchi = html.matchAll(/<script[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, contenuto] of blocchi) {
    try {
      const r = cercaRicetta(JSON.parse(contenuto.trim()) as Json);
      if (r) return r;
    } catch {
      // blocco malformato: si prova il successivo
    }
  }
  return null;
}

/** Durata ISO 8601 ("PT1H30M") in minuti; null se assente o non leggibile. */
export function minutiDaDurata(d: Json | undefined): number | null {
  if (typeof d !== "string") return null;
  const m = d.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/i);
  if (!m || (!m[1] && !m[2] && !m[3])) return null;
  return Number(m[1] ?? 0) * 1440 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

const testi = (x: Json | undefined): string[] => {
  if (typeof x === "string") return [testoDaHtml(x)];
  if (typeof x === "number") return [String(x)];
  if (Array.isArray(x)) return x.flatMap(testi);
  return [];
};

/** Passaggi da `recipeInstructions`: testo, HowToStep, HowToSection (con il nome della sezione). */
export function passaggiJsonLd(x: Json | undefined): string[] {
  if (typeof x === "string") return testoDaHtml(x).split(/\n+/).map((s) => s.trim()).filter(Boolean);
  if (Array.isArray(x)) return x.flatMap(passaggiJsonLd);
  if (x && typeof x === "object") {
    if (x["@type"] === "HowToSection" || "itemListElement" in x) {
      const nome = typeof x.name === "string" ? testoDaHtml(x.name) : "";
      const dentro = passaggiJsonLd(x.itemListElement);
      return nome ? [`${nome}:`, ...dentro] : dentro;
    }
    return testi(x.text ?? x.name);
  }
  return [];
}

export interface RicettaDaPagina {
  titolo: string;
  porzioni: string | null;
  preparazioneMin: number | null;
  cotturaMin: number | null;
  totaleMin: number | null;
  ingredienti: string[];
  passaggi: string[];
  note: string | null;
}

export function datiRicetta(r: Oggetto): RicettaDaPagina {
  const porz = testi(r.recipeYield);
  return {
    titolo: testi(r.name)[0] ?? "",
    porzioni: porz.length ? porz.join(" / ") : null,
    preparazioneMin: minutiDaDurata(r.prepTime),
    cotturaMin: minutiDaDurata(r.cookTime),
    totaleMin: minutiDaDurata(r.totalTime),
    ingredienti: testi(r.recipeIngredient ?? r.ingredients).map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean),
    passaggi: passaggiJsonLd(r.recipeInstructions),
    note: testi(r.description)[0] ?? null,
  };
}

/** Testo compatto per l'IA: pochi token, nessun rumore della pagina [D94]. */
export function testoPerIA(d: RicettaDaPagina): string {
  const tempi = [
    d.preparazioneMin !== null ? `preparazione ${d.preparazioneMin} minuti` : null,
    d.cotturaMin !== null ? `cottura ${d.cotturaMin} minuti` : null,
    d.preparazioneMin === null && d.cotturaMin === null && d.totaleMin !== null ? `tempo totale ${d.totaleMin} minuti` : null,
  ].filter(Boolean);
  return [
    d.titolo,
    d.porzioni ? `Porzioni: ${d.porzioni}` : null,
    tempi.length ? `Tempi: ${tempi.join(", ")}` : null,
    d.note ? `Descrizione: ${d.note}` : null,
    "Ingredienti:",
    ...d.ingredienti.map((i) => `- ${i}`),
    "Procedimento:",
    ...d.passaggi.map((p, i) => `${i + 1}. ${p}`),
  ]
    .filter((x): x is string => !!x)
    .join("\n");
}

/** Testo principale di una pagina senza dati strutturati: preferisce <article> e <main>, toglie menu e script. */
export function testoPrincipale(html: string, massimo = 15_000): string {
  const senza = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|iframe)\b[\s\S]*?<\/\1>/gi, " ");
  const parte = senza.match(/<article\b[\s\S]*?<\/article>/i)?.[0] ?? senza.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? senza.match(/<body\b[\s\S]*?<\/body>/i)?.[0] ?? senza;
  const testo = testoDaHtml(parte.replace(/<\/(p|div|li|h[1-6]|tr|section)>/gi, "\n").replace(/<li\b[^>]*>/gi, "\n- "))
    .split("\n")
    .map((r) => r.trim())
    .filter((r, i, a) => r && r !== a[i - 1])
    .join("\n");
  return testo.length > massimo ? `${testo.slice(0, massimo)}…` : testo;
}

/** Titolo e descrizione dai metadati (og:… o name="description"): per i social è la didascalia, spesso tagliata [D96]. */
export function metadati(html: string): { titolo: string | null; descrizione: string | null } {
  const meta = (chiave: string) => {
    const re = new RegExp(`<meta[^>]+(?:property|name)\\s*=\\s*["']${chiave}["'][^>]*>`, "i");
    const tag = html.match(re)?.[0];
    const v = tag?.match(/content\s*=\s*"([^"]*)"|content\s*=\s*'([^']*)'/i);
    return v ? decodificaEntita(v[1] ?? v[2] ?? "").trim() || null : null;
  };
  return { titolo: meta("og:title"), descrizione: meta("og:description") ?? meta("description") };
}
