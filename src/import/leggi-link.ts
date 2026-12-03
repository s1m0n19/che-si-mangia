/**
 * Import da link (ARCHITETTURA §4.4, D94, D96). Solo lato server: l'azione che lo usa controlla la sessione.
 * 1. scarica la pagina in modo sicuro;
 * 2. social: prova la didascalia dai metadati, altrimenti istruzioni per copiarla [D96];
 * 3. dati schema.org/Recipe → IA (pochi token); senza IA, conversione semplice [D94];
 * 4. altrimenti testo principale → IA.
 */
import "server-only";
import type { PropostaIngrediente } from "@/domain/proposte";
import type { Ricetta } from "@/domain/ricetta";
import { social, type Social } from "./indirizzi";
import { datiRicetta, metadati, ricettaJsonLd, testoPerIA, testoPrincipale } from "./pagina";
import { ricettaSenzaIA } from "./righe";
import { ErroreScaricamento, scaricaPagina } from "./scarica";
import { strutturaConElenco, type MotivoErrore } from "./strutturazione";

export type EsitoLink =
  | { ok: true; ricetta: Ricetta; proposte: PropostaIngrediente[]; link: string; sito: string; senzaIA: boolean }
  | { ok: false; motivo: MotivoErrore | "pagina" | "social"; messaggio: string; link?: string; social?: Social };

const NOMI_SOCIAL: Record<Social, string> = { instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook" };

/** Una didascalia sembra una ricetta se è abbastanza lunga e ha l'aria di un elenco di ingredienti o di dosi. */
function sembraRicetta(testo: string): boolean {
  return testo.length >= 150 && /\b(\d+\s?(g|gr|ml|kg)\b|cucchia|ingredienti|q\.?b\.?)/i.test(testo);
}

export async function leggiLink(indirizzo: string): Promise<EsitoLink> {
  let pagina: { url: URL; html: string };
  try {
    pagina = await scaricaPagina(indirizzo);
  } catch (e) {
    if (e instanceof ErroreScaricamento) {
      // Per i social il blocco è normale: si va dritti alle istruzioni [D96].
      try {
        const s = social(new URL(/^https?:\/\//i.test(indirizzo.trim()) ? indirizzo.trim() : `https://${indirizzo.trim()}`));
        if (s) return istruzioniSocial(s, indirizzo.trim());
      } catch {}
      return { ok: false, motivo: "pagina", messaggio: e.message };
    }
    console.error("Import da link non riuscito", e);
    return { ok: false, motivo: "pagina", messaggio: "Non riesco a leggere questa pagina. Riprova tra poco, oppure copia il testo e usa «Incolla testo»." };
  }

  const link = pagina.url.href;
  const sito = pagina.url.hostname.replace(/^www\./, "");
  const s = social(pagina.url);

  if (s) {
    const didascalia = metadati(pagina.html).descrizione ?? "";
    if (!sembraRicetta(didascalia)) return istruzioniSocial(s, link);
    const r = await strutturaConElenco(didascalia);
    return r.ok ? { ...r, link, sito, senzaIA: false } : { ...r, link };
  }

  const jsonLd = ricettaJsonLd(pagina.html);
  if (jsonLd) {
    const dati = datiRicetta(jsonLd);
    if (dati.ingredienti.length) {
      const r = await strutturaConElenco(testoPerIA(dati));
      if (r.ok) return { ...r, link, sito, senzaIA: false };
      // Senza IA (tetto o guasto) i dati strutturati bastano per una revisione da correggere [D94].
      if (r.motivo === "tetto_raggiunto" || r.motivo === "non_disponibile") return { ok: true, ricetta: ricettaSenzaIA(dati), proposte: [], link, sito, senzaIA: true };
      return { ...r, link };
    }
  }

  const testo = testoPrincipale(pagina.html);
  if (testo.length < 200) return { ok: false, motivo: "pagina", messaggio: "In questa pagina non trovo il testo di una ricetta. Se la vedi nel browser, copiala e usa «Incolla testo».", link };
  const r = await strutturaConElenco(`Pagina ${sito}\n\n${testo}`);
  if (!r.ok && r.motivo === "risposta_non_valida")
    return { ok: false, motivo: "pagina", messaggio: "In questa pagina non riesco a trovare una ricetta completa. Se la vedi nel browser, copiala e usa «Incolla testo».", link };
  return r.ok ? { ...r, link, sito, senzaIA: false } : { ...r, link };
}

function istruzioniSocial(s: Social, link: string): EsitoLink {
  return {
    ok: false,
    motivo: "social",
    social: s,
    link,
    messaggio: `${NOMI_SOCIAL[s]} non mi lascia leggere la didascalia completa del post. Aprilo nell'app, copia la didascalia (tieni premuto il testo, oppure «…» → Copia) e incollala qui sotto: il link resterà come fonte. Se la ricetta è solo nel video, dal link non posso leggerla.`,
  };
}
