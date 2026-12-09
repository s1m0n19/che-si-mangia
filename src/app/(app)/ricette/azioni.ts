"use server";
/**
 * Azioni server dell'archivio: ogni azione controlla la sessione e la forma dei dati
 * ricevuti prima di toccare il database (i dati dal browser non sono affidabili).
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { richiediSessione } from "@/auth/sessione";
import { salvaStatoCottura } from "@/data/cucina";
import { segnaIdeaSalvata } from "@/data/idee";
import { creaIngrediente, type EsitoNuovoIngrediente } from "@/data/ingredienti";
import { eliminaRicetta, impostaPreferito, salvaRicetta, segnaAperta, type EsitoSalvataggio } from "@/data/ricette";
import { ORIGINI } from "@/domain/archivio";
import { NuovoIngrediente } from "@/domain/nuovo-ingrediente";
import { Ricetta } from "@/domain/ricetta";

const Id = z.number().int().positive();

const Modo = z.discriminatedUnion("tipo", [
  z.object({
    tipo: z.literal("nuova"),
    origine: z.enum(ORIGINI),
    linkOrigine: z.string().url().nullable(),
    ricettaDiPartenzaId: Id.nullable(),
    /** Idea dell'IA da cui viene la ricetta: dopo il salvataggio esce da "Idee recenti" [D56]. */
    idea: z.strictObject({ id: Id, indice: z.number().int().min(0).max(9) }).optional(),
  }),
  z.object({ tipo: z.literal("aggiorna"), id: Id }),
]);

const datiNonValidi = { ok: false as const, problemi: ["dati non validi"], mancanti: [] };

/** Salva nuova, aggiorna o salva come nuova [RF-14]. Restituisce problemi o ingredienti fuori elenco. */
export async function salvaRicettaAzione(ricetta: unknown, modo: unknown): Promise<EsitoSalvataggio> {
  await richiediSessione();
  const r = Ricetta.safeParse(ricetta);
  const m = Modo.safeParse(modo);
  if (!r.success || !m.success) return datiNonValidi;
  const { idea, ...modoArchivio } = m.data.tipo === "nuova" ? m.data : { ...m.data, idea: undefined };
  const esito = await salvaRicetta(r.data, modoArchivio);
  if (esito.ok) {
    revalidatePath("/ricette", "layout");
    if (idea) {
      await segnaIdeaSalvata(idea.id, idea.indice, esito.id);
      revalidatePath("/idee", "layout");
    }
  }
  return esito;
}

export async function eliminaRicettaAzione(id: unknown): Promise<void> {
  await richiediSessione();
  const i = Id.parse(id);
  await eliminaRicetta(i);
  revalidatePath("/ricette", "layout");
  redirect("/ricette");
}

export async function impostaPreferitoAzione(id: unknown, preferito: unknown): Promise<void> {
  await richiediSessione();
  await impostaPreferito(Id.parse(id), z.boolean().parse(preferito));
  revalidatePath("/ricette", "layout");
}

/** Chiamata dalla scheda quando viene davvero aperta (non durante il prefetch). */
export async function segnaApertaAzione(id: unknown): Promise<void> {
  await richiediSessione();
  await segnaAperta(Id.parse(id));
}

export async function creaIngredienteAzione(dati: unknown): Promise<EsitoNuovoIngrediente> {
  await richiediSessione();
  const n = NuovoIngrediente.safeParse(dati);
  if (!n.success) return { ok: false, problemi: ["dati non validi"] };
  return creaIngrediente(n.data);
}

const StatoCottura = z.object({
  persone: z.number().int().min(1).max(99),
  ingredientiSpuntati: z.array(z.number().int().min(0)).max(200),
  passaggiSpuntati: z.array(z.number().int().min(0)).max(200),
});

/** Apre o aggiorna lo stato di cottura di oggi ("In corso oggi") [RF-45]. Non ricarica la pagina. */
export async function salvaStatoCotturaAzione(id: unknown, stato: unknown): Promise<boolean> {
  await richiediSessione();
  const i = Id.safeParse(id);
  const s = StatoCottura.safeParse(stato);
  if (!i.success || !s.success) return false;
  return salvaStatoCottura(i.data, s.data);
}
