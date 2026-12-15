/**
 * Export e ripristino (SPEC §14, RF-70…72, CA-15, ARCHITETTURA §5, D52, D79). Logica pura, con test:
 * formato versionato del file dati, controllo dei collegamenti prima del ripristino, riepilogo per
 * l'anteprima, conversione in schema.org/Recipe e data dell'ultima copia.
 */
import { z } from "zod";
import { ORIGINI } from "./archivio";
import { FUSO_ORARIO, giornoDi } from "./cucina";
import { formattaQuantita, NOMI_PORTATE } from "./formato";
import { ATTREZZI, DIFFICOLTA, PORTATE, UNITA } from "./ricetta";

export const FORMATO_EXPORT = "che-si-mangia-export";
/** Versione 2 (fase 9): ricette con difficoltà e attrezzatura. La versione 1 si converte al ripristino. */
export const VERSIONE_EXPORT = 2;

const GIORNO_MS = 24 * 60 * 60 * 1000;
const id = z.number().int().positive();
const istante = z.iso.datetime({ offset: true });
const proprietaVariante = z.boolean().nullable();

export const FamigliaExport = z.strictObject({
  id,
  nome: z.string().min(1),
  categoria: z.string().min(1),
  glutine: z.boolean(),
  lattosio: z.boolean(),
  carnePesce: z.boolean(),
  origineAnimale: z.boolean(),
  creatoIl: istante,
});

export const VarianteExport = z.strictObject({
  id,
  famigliaId: id,
  nome: z.string().min(1),
  /** null = eredita dalla famiglia [D34]. */
  glutine: proprietaVariante,
  lattosio: proprietaVariante,
  carnePesce: proprietaVariante,
  origineAnimale: proprietaVariante,
  creatoIl: istante,
});

export const SinonimoExport = z.strictObject({
  id,
  testo: z.string().min(1),
  /** Un sinonimo appartiene a una variante oppure a una famiglia [D69]. */
  varianteId: id.nullable(),
  famigliaId: id.nullable(),
});

export const RigaExport = z.strictObject({
  gruppo: z.string().nullable(),
  varianteId: id,
  quantita: z.number().nullable(),
  unita: z.enum(UNITA).nullable(),
  quantitaTesto: z.string().nullable(),
  valoreOriginale: z.string().nullable(),
  nota: z.string().nullable(),
  facoltativo: z.boolean(),
});

export const RicettaExport = z.strictObject({
  id,
  titolo: z.string().min(1),
  portata: z.enum(PORTATE),
  porzioni: z.number().int().min(1),
  tempoPreparazioneMin: z.number().int().min(0).nullable(),
  tempoCotturaMin: z.number().int().min(0).nullable(),
  difficolta: z.enum(DIFFICOLTA).nullable(),
  attrezzatura: z.array(z.enum(ATTREZZI)),
  note: z.string().nullable(),
  preferito: z.boolean(),
  origine: z.enum(ORIGINI),
  linkOrigine: z.string().nullable(),
  ricettaDiPartenzaId: id.nullable(),
  creataIl: istante,
  modificataIl: istante,
  apertaIl: istante.nullable(),
  /** Id dei tag, in ordine alfabetico. */
  tag: z.array(id),
  ingredienti: z.array(RigaExport),
  passaggi: z.array(z.string()),
});

export const FileExport = z.strictObject({
  formato: z.literal(FORMATO_EXPORT),
  versione: z.literal(VERSIONE_EXPORT),
  esportatoIl: istante,
  dati: z.strictObject({
    ricette: z.array(RicettaExport),
    ingredienti: z.strictObject({
      famiglie: z.array(FamigliaExport),
      varianti: z.array(VarianteExport),
      sinonimi: z.array(SinonimoExport),
    }),
    tag: z.array(z.strictObject({ id, nome: z.string().min(1) })),
    /** Id delle varianti nella base fissa [D92]. */
    baseFissa: z.array(id),
    impostazioni: z.strictObject({ stileCucina: z.string(), tettoEur: z.number().int().min(0).max(20) }),
  }),
});

export type FamigliaExport = z.infer<typeof FamigliaExport>;
export type VarianteExport = z.infer<typeof VarianteExport>;
export type SinonimoExport = z.infer<typeof SinonimoExport>;
export type RicettaExport = z.infer<typeof RicettaExport>;
export type FileExport = z.infer<typeof FileExport>;
export type DatiExport = FileExport["dati"];

/** Nome del file: "che-si-mangia-2026-12-14.json" (giorno di Roma). */
export function nomeFileExport(adesso: Date, tipo: "completo" | "schema-org" = "completo"): string {
  return `che-si-mangia${tipo === "schema-org" ? "-schema-org" : ""}-${giornoDi(adesso)}.json`;
}

export function creaFileExport(dati: DatiExport, adesso: Date): FileExport {
  return { formato: FORMATO_EXPORT, versione: VERSIONE_EXPORT, esportatoIl: adesso.toISOString(), dati };
}

export type EsitoLettura = { ok: true; file: FileExport } | { ok: false; problemi: string[] };

/**
 * Convalida completa di un file prima del ripristino [§5.2]: formato, versione, struttura,
 * poi collegamenti e nomi unici. Nulla si tocca se c'è anche un solo problema.
 */
export function leggiFileExport(contenuto: unknown): EsitoLettura {
  if (typeof contenuto !== "object" || contenuto === null || (contenuto as { formato?: unknown }).formato !== FORMATO_EXPORT)
    return { ok: false, problemi: ["Non è una copia di «Che si mangia?»: scegli il file completo (non quello schema.org)."] };
  const versione = (contenuto as { versione?: unknown }).versione;
  if (typeof versione === "number" && versione > VERSIONE_EXPORT)
    return { ok: false, problemi: [`Il file è di una versione più recente dell'app (${versione}): aggiorna l'app prima di ripristinarlo.`] };
  const p = FileExport.safeParse(versione === 1 ? daVersione1(contenuto as { dati?: { ricette?: unknown } }) : contenuto);
  if (!p.success) return { ok: false, problemi: p.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "file"}: ${i.message}`) };
  const problemi = controllaCollegamenti(p.data.dati);
  return problemi.length ? { ok: false, problemi } : { ok: true, file: p.data };
}

/** File della versione 1 (prima della fase 9): ricette senza difficoltà né attrezzatura. */
function daVersione1(c: { dati?: { ricette?: unknown } }): unknown {
  const ricette = Array.isArray(c.dati?.ricette) ? c.dati.ricette.map((r) => (typeof r === "object" && r !== null ? { difficolta: null, attrezzatura: [], ...r } : r)) : c.dati?.ricette;
  return { ...c, versione: VERSIONE_EXPORT, dati: { ...c.dati, ricette } };
}

/** Collegamenti e nomi unici (come gli indici unici del database, senza distinguere maiuscole). */
export function controllaCollegamenti(d: DatiExport): string[] {
  const problemi: string[] = [];
  const aggiungi = (s: string) => problemi.length < 20 && problemi.push(s);

  function unici<T>(cosa: string, righe: T[], chiave: (r: T) => string | number) {
    const visti = new Set<string | number>();
    for (const r of righe) {
      const k = chiave(r);
      if (visti.has(k)) aggiungi(`${cosa} doppio: ${k}`);
      visti.add(k);
    }
    return visti;
  }
  const minuscolo = (s: string) => s.toLocaleLowerCase("it");

  const famiglie = unici("Id di famiglia", d.ingredienti.famiglie, (f) => f.id);
  const varianti = unici("Id di variante", d.ingredienti.varianti, (v) => v.id);
  unici("Id di sinonimo", d.ingredienti.sinonimi, (s) => s.id);
  const tag = unici("Id di tag", d.tag, (t) => t.id);
  const ricette = unici("Id di ricetta", d.ricette, (r) => r.id);
  unici("Nome di famiglia", d.ingredienti.famiglie, (f) => minuscolo(f.nome));
  unici("Nome di variante", d.ingredienti.varianti, (v) => minuscolo(v.nome));
  unici("Sinonimo", d.ingredienti.sinonimi, (s) => minuscolo(s.testo));
  unici("Tag", d.tag, (t) => minuscolo(t.nome));
  unici("Base fissa: variante", d.baseFissa, (v) => v);

  for (const v of d.ingredienti.varianti) if (!famiglie.has(v.famigliaId)) aggiungi(`La variante «${v.nome}» punta a una famiglia che non c'è (${v.famigliaId})`);
  for (const s of d.ingredienti.sinonimi) {
    if ((s.varianteId === null) === (s.famigliaId === null)) aggiungi(`Il sinonimo «${s.testo}» deve appartenere a una variante oppure a una famiglia`);
    else if (s.varianteId !== null && !varianti.has(s.varianteId)) aggiungi(`Il sinonimo «${s.testo}» punta a una variante che non c'è`);
    else if (s.famigliaId !== null && !famiglie.has(s.famigliaId)) aggiungi(`Il sinonimo «${s.testo}» punta a una famiglia che non c'è`);
  }
  for (const v of d.baseFissa) if (!varianti.has(v)) aggiungi(`La base fissa contiene una variante che non c'è (${v})`);
  for (const r of d.ricette) {
    if (r.ricettaDiPartenzaId !== null && !ricette.has(r.ricettaDiPartenzaId)) aggiungi(`«${r.titolo}» nasce da una ricetta che non c'è (${r.ricettaDiPartenzaId})`);
    for (const t of r.tag) if (!tag.has(t)) aggiungi(`«${r.titolo}» ha un tag che non c'è (${t})`);
    r.ingredienti.forEach((x, i) => {
      if (!varianti.has(x.varianteId)) aggiungi(`«${r.titolo}», ingrediente ${i + 1}: variante che non c'è (${x.varianteId})`);
      const numerica = x.quantita !== null && x.unita !== null && x.quantitaTesto === null;
      const aTesto = x.quantita === null && x.unita === null && x.quantitaTesto !== null;
      if (!numerica && !aTesto) aggiungi(`«${r.titolo}», ingrediente ${i + 1}: serve quantità con unità oppure quantità a testo`);
    });
  }
  return problemi;
}

export interface Riepilogo {
  ricette: number;
  famiglie: number;
  varianti: number;
  sinonimi: number;
  tag: number;
  baseFissa: number;
}

export function riepilogo(d: DatiExport): Riepilogo {
  return {
    ricette: d.ricette.length,
    famiglie: d.ingredienti.famiglie.length,
    varianti: d.ingredienti.varianti.length,
    sinonimi: d.ingredienti.sinonimi.length,
    tag: d.tag.length,
    baseFissa: d.baseFissa.length,
  };
}

/** Ricette di oggi che il ripristino eliminerebbe (stesso id non presente nel file), per l'anteprima. */
export function ricetteCheSpariscono(file: DatiExport, attuali: { id: number; titolo: string }[]): string[] {
  const nelFile = new Set(file.ricette.map((r) => r.id));
  return attuali.filter((r) => !nelFile.has(r.id)).map((r) => r.titolo);
}

/** "PT1H15M" per 75 minuti (durata ISO 8601 di schema.org). */
export function durataIso(minuti: number): string {
  const h = Math.floor(minuti / 60);
  const m = minuti % 60;
  return `PT${h ? `${h}H` : ""}${m || !h ? `${m}M` : ""}`;
}

/**
 * Export schema.org/Recipe [RF-71, §5.3]: un JSON-LD con un `Recipe` per ricetta. Famiglie e proprietà
 * degli ingredienti non sono rappresentabili: formato "con perdita" [D52], non serve per il ripristino.
 */
export function versoSchemaOrg(d: DatiExport) {
  const nomi = new Map(d.ingredienti.varianti.map((v) => [v.id, v.nome]));
  const tag = new Map(d.tag.map((t) => [t.id, t.nome]));
  return {
    "@context": "https://schema.org",
    "@graph": d.ricette.map((r) => {
      const totale = (r.tempoPreparazioneMin ?? 0) + (r.tempoCotturaMin ?? 0);
      const parole = r.tag.map((t) => tag.get(t)).filter(Boolean);
      return {
        "@type": "Recipe",
        name: r.titolo,
        recipeCategory: NOMI_PORTATE[r.portata],
        recipeYield: `${r.porzioni} ${r.porzioni === 1 ? "persona" : "persone"}`,
        ...(r.tempoPreparazioneMin !== null && { prepTime: durataIso(r.tempoPreparazioneMin) }),
        ...(r.tempoCotturaMin !== null && { cookTime: durataIso(r.tempoCotturaMin) }),
        ...(totale > 0 && { totalTime: durataIso(totale) }),
        ...(parole.length > 0 && { keywords: parole.join(", ") }),
        ...(r.note && { description: r.note }),
        ...(r.attrezzatura.length > 0 && { tool: r.attrezzatura.map((a) => ({ "@type": "HowToTool", name: a })) }),
        ...(r.linkOrigine && { isBasedOn: r.linkOrigine }),
        dateCreated: r.creataIl,
        dateModified: r.modificataIl,
        inLanguage: "it",
        recipeIngredient: r.ingredienti.map((x) => {
          const quantita = formattaQuantita(x);
          const nome = nomi.get(x.varianteId) ?? "";
          return [x.gruppo ? `${x.gruppo}: ` : "", quantita ? `${quantita} ` : "", nome, x.nota ? `, ${x.nota}` : "", x.facoltativo ? " (facoltativo)" : ""].join("");
        }),
        recipeInstructions: r.passaggi.map((testo) => ({ "@type": "HowToStep", text: testo })),
      };
    }),
  };
}

/** Promemoria [RF-73]: la copia va rifatta dopo 30 giorni. */
export const GIORNI_PROMEMORIA = 30;

/** "Ultima copia il 2 novembre, 42 giorni fa"; senza copie, null. */
export function descriviUltimoExport(ultimo: Date | null, adesso: Date): string | null {
  if (!ultimo) return null;
  const giorni = Math.round((Date.parse(giornoDi(adesso)) - Date.parse(giornoDi(ultimo))) / GIORNO_MS);
  const data = new Intl.DateTimeFormat("it-IT", { timeZone: FUSO_ORARIO, day: "numeric", month: "long" }).format(ultimo);
  const quando = giorni <= 0 ? "oggi" : giorni === 1 ? "ieri" : `${giorni} giorni fa`;
  return giorni <= 1 ? `Ultima copia ${quando}` : `Ultima copia il ${data}, ${quando}`;
}

/** La copia è vecchia (o non c'è mai stata, con ricette in archivio): serve il promemoria. */
export function copiaDaRifare(ultimo: Date | null, adesso: Date, ricette: number): boolean {
  if (!ultimo) return ricette > 0;
  return adesso.getTime() - ultimo.getTime() > GIORNI_PROMEMORIA * GIORNO_MS;
}

/** Testo del promemoria nella home: "L'ultima è del 2 novembre: da allora hai aggiunto 4 ricette." */
export function testoPromemoria(ultimo: Date | null, nuove: number): string {
  if (!ultimo) return "Non hai ancora scaricato una copia dell'archivio.";
  const data = new Intl.DateTimeFormat("it-IT", { timeZone: FUSO_ORARIO, day: "numeric", month: "long" }).format(ultimo);
  if (nuove === 0) return `L'ultima è del ${data}.`;
  return `L'ultima è del ${data}: da allora hai aggiunto ${nuove === 1 ? "1 ricetta" : `${nuove} ricette`}.`;
}

/** "Più tardi" nasconde il promemoria per una settimana (solo su questo dispositivo). */
export const GIORNI_RINVIO_PROMEMORIA = 7;
