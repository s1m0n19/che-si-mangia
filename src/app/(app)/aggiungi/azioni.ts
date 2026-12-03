"use server";
/**
 * Inserimento con l'IA (fase 5): dal testo o da un link alla revisione precompilata.
 * Nulla si salva qui: il risultato va in revisione, dove l'utente controlla e salva [CA-07].
 */
import { z } from "zod";
import { richiediSessione } from "@/auth/sessione";
import { leggiLink, type EsitoLink } from "@/import/leggi-link";
import { strutturaConElenco, type EsitoStrutturazione } from "@/import/strutturazione";

const Testo = z.string().trim().min(20, "Il testo è troppo corto per essere una ricetta.").max(20_000, "Il testo è troppo lungo: incolla solo la ricetta.");

export async function strutturaTestoAzione(testo: unknown): Promise<EsitoStrutturazione> {
  await richiediSessione();
  const t = Testo.safeParse(testo);
  if (!t.success) return { ok: false, motivo: "dati", messaggio: t.error.issues[0]?.message ?? "Testo non valido." };
  return strutturaConElenco(t.data);
}

/** Import da link [CA-09, D94, D96]: pagina scaricata in modo sicuro, poi revisione precompilata. */
export async function leggiLinkAzione(indirizzo: unknown): Promise<EsitoLink> {
  await richiediSessione();
  const i = z.string().trim().min(4).max(2000).safeParse(indirizzo);
  if (!i.success) return { ok: false, motivo: "dati", messaggio: "Incolla l'indirizzo di una pagina." };
  return leggiLink(i.data);
}
