"use server";
/**
 * Idee dell'IA da "Cosa cucino?" [RF-30, RF-35, RF-36, CA-10]: solo su richiesta esplicita.
 * Il browser manda id e filtri della ricerca; qui si ricavano i nomi, il contesto [D35] e,
 * con "Altre idee", i titoli da evitare [D69]. Ogni richiesta resta 7 giorni in "Idee recenti" [D56].
 */
import { z } from "zod";
import { ErroreIA, proponiIdee, riconosciIngredienti, statoTettoDelMese, type Restrizione as RestrizioneIA } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import type { TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { elencoPerRevisione } from "@/data/ingredienti";
import { contestoIA, creaRichiestaIdee, leggiRichiestaIdee, nomiVarianti, numeroIdeeRecenti } from "@/data/idee";
import { ideeDaEvitare, PERSONE_PREDEFINITE, type ParametriIdee } from "@/domain/idee";
import { NOMI_RESTRIZIONI, RESTRIZIONI } from "@/domain/ricerca";
import { normalizzaNome } from "@/domain/testo";
import { ATTREZZI, Attrezzo, PORTATE, type Idea } from "@/domain/ricetta";

const Id = z.number().int().positive();

const RichiestaIdee = z.strictObject({
  dichiarati: z.array(Id).max(60),
  staseraManca: z.array(Id).max(200),
  esclusi: z.array(Id).max(60),
  restrizioni: z.array(z.enum(RESTRIZIONI)).max(RESTRIZIONI.length),
  tempoMax: z.number().int().positive().max(24 * 60).nullable(),
  portata: z.enum(PORTATE).nullable(),
  persone: z.number().int().min(1).max(99).nullable(),
  difficoltaMax: z.enum(["facile", "media"]).nullable(),
  senzaAttrezzi: z.array(Attrezzo).max(ATTREZZI.length),
  richiesta: z.string().trim().max(300),
  /** Richiesta precedente, per "Altre idee". */
  precedente: Id.nullable(),
});

export type EsitoIdee =
  | { ok: true; id: number; idee: Idea[]; tetto: TettoVisibile; recenti: number }
  | { ok: false; messaggio: string; tetto?: TettoVisibile };

export async function proponiIdeeAzione(dati: unknown): Promise<EsitoIdee> {
  await richiediSessione();
  const d = RichiestaIdee.safeParse(dati);
  if (!d.success) return { ok: false, messaggio: "Richiesta non valida: ricarica la pagina e riprova." };
  const r = d.data;

  const precedente = r.precedente ? await leggiRichiestaIdee(r.precedente) : null;
  const [contesto, ingredienti, esclusioni] = await Promise.all([contestoIA(r.staseraManca), nomiVarianti(r.dichiarati), nomiVarianti(r.esclusi)]);
  const parametri: ParametriIdee = {
    contesto,
    filtri: {
      ingredienti,
      persone: r.persone ?? PERSONE_PREDEFINITE,
      restrizioni: r.restrizioni,
      esclusioni,
      tempoMaxMin: r.tempoMax,
      portata: r.portata,
      richiestaLibera: r.richiesta || null,
      difficoltaMax: r.difficoltaMax,
      senzaAttrezzi: r.senzaAttrezzi,
    },
    evita: precedente ? ideeDaEvitare(precedente.parametri.evita, precedente.idee) : [],
  };

  try {
    const risposta = await proponiIdee(
      parametri.contesto,
      { ...parametri.filtri, restrizioni: parametri.filtri.restrizioni.map((x) => NOMI_RESTRIZIONI[x] as RestrizioneIA) },
      parametri.evita,
    );
    const id = await creaRichiestaIdee(parametri, risposta.dati.idee);
    const [tetto, recenti] = await Promise.all([statoTettoDelMese(), numeroIdeeRecenti()]);
    return { ok: true, id, idee: risposta.dati.idee, tetto, recenti };
  } catch (e) {
    const tetto = await statoTettoDelMese();
    if (e instanceof ErroreIA && e.motivo === "tetto_raggiunto")
      return { ok: false, tetto, messaggio: `Hai raggiunto il tetto di spesa IA di questo mese: le idee tornano disponibili ${tetto.riapre}.` };
    if (e instanceof ErroreIA && e.motivo === "risposta_non_valida")
      return { ok: false, tetto, messaggio: "L'IA non è riuscita a proporre idee valide questa volta. Riprova, magari cambiando la richiesta." };
    console.error("Idee non riuscite", e);
    return { ok: false, tetto, messaggio: "Il servizio IA non risponde in questo momento. Riprova tra poco." };
  }
}

export type EsitoRiconoscimento =
  | { ok: true; voci: { testo: string; id: number | null; nome: string | null }[] }
  | { ok: false; messaggio: string };

/** Ingredienti a parole: i pezzi che il dispositivo non ha riconosciuto vanno all'IA, con i nomi dell'elenco. */
export async function riconosciIngredientiAzione(dati: unknown): Promise<EsitoRiconoscimento> {
  await richiediSessione();
  const p = z.strictObject({ testi: z.array(z.string().trim().min(1).max(60)).min(1).max(10) }).safeParse(dati);
  if (!p.success) return { ok: false, messaggio: "Richiesta non valida." };
  const elenco = await elencoPerRevisione();
  try {
    const r = await riconosciIngredienti(p.data.testi, elenco.voci.map((v) => v.nome));
    const perNome = new Map(elenco.voci.map((v) => [normalizzaNome(v.nome), v]));
    return {
      ok: true,
      voci: r.dati.voci.map((v) => {
        const voce = v.ingrediente ? perNome.get(normalizzaNome(v.ingrediente)) : undefined;
        return { testo: v.testo, id: voce?.id ?? null, nome: voce?.nome ?? null };
      }),
    };
  } catch (e) {
    if (e instanceof ErroreIA && e.motivo === "tetto_raggiunto") return { ok: false, messaggio: "Tetto di spesa IA raggiunto: scegli a mano gli ingredienti che restano." };
    console.error("Riconoscimento non riuscito", e);
    return { ok: false, messaggio: "L'IA non risponde in questo momento: scegli a mano gli ingredienti che restano." };
  }
}
