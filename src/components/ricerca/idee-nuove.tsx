"use client";

import { ChevronRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { proponiIdeeAzione } from "@/app/(app)/cosa-cucino/azioni";
import { RigaCosto, type TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { formattaMinuti, NOMI_PORTATE } from "@/domain/formato";
import type { DifficoltaMassima } from "@/domain/filtri";
import type { Restrizione } from "@/domain/ricerca";
import type { Attrezzo, Idea, Portata } from "@/domain/ricetta";
import { formattaEuro } from "@/domain/tetto";

export interface FiltriIdee {
  dichiarati: number[];
  staseraManca: number[];
  esclusi: number[];
  restrizioni: Restrizione[];
  tempoMax: number | null;
  portata: Portata | null;
  persone: number | null;
  difficoltaMax: DifficoltaMassima;
  senzaAttrezzi: Attrezzo[];
}

export interface IdeeMostrate {
  id: number;
  idee: Idea[];
}

/**
 * "Proponimi qualcosa di nuovo" [RF-30, RF-35, RF-36, CA-10]: l'IA si chiama solo da qui, su richiesta.
 * Con il tetto raggiunto il pulsante si spegne con la data di riapertura [CA-14].
 */
export function IdeeNuove({
  filtri,
  richiesta,
  idee,
  onRichiesta,
  onIdee,
  tetto: tettoIniziale,
  recenti: recentiIniziali,
}: {
  filtri: FiltriIdee;
  richiesta: string;
  idee: IdeeMostrate | null;
  onRichiesta: (testo: string) => void;
  onIdee: (idee: IdeeMostrate) => void;
  tetto: TettoVisibile;
  recenti: number;
}) {
  const idCampo = useId();
  const [tetto, setTetto] = useState(tettoIniziale);
  const [recenti, setRecenti] = useState(recentiIniziali);
  const [errore, setErrore] = useState<string | null>(null);
  const [inAttesa, avvia] = useTransition();
  const bloccato = tetto.livello === "bloccato";

  const chiedi = (altre: boolean) => {
    if (bloccato || inAttesa) return;
    setErrore(null);
    avvia(async () => {
      const esito = await proponiIdeeAzione({ ...filtri, richiesta, precedente: altre && idee ? idee.id : null });
      if (esito.tetto) setTetto(esito.tetto);
      if (esito.ok) {
        setRecenti(esito.recenti);
        onIdee({ id: esito.id, idee: esito.idee });
      } else setErrore(esito.messaggio);
    });
  };

  const linkRecenti = recenti > 0 && (
    <Link
      href="/idee"
      className="flex min-h-12 flex-1 items-center justify-center rounded-full border-[1.5px] border-input px-4 text-base font-semibold hover:border-primary md:flex-none"
    >
      Idee recenti ({recenti})
    </Link>
  );

  return (
    <section aria-labelledby="idee-nuove" className="flex flex-col gap-3 rounded-2xl border-[1.5px] bg-card p-3.5 md:p-4">
      <h2 id="idee-nuove" className="flex items-center gap-2 text-xl font-semibold">
        <Sparkles aria-hidden className="size-4.5 text-primary" strokeWidth={1.8} />
        Idee nuove
      </h2>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={idCampo} className="text-sm font-semibold text-muted-foreground">
          Vuoi chiedere qualcosa in particolare? <span className="font-normal">(facoltativo)</span>
        </label>
        <input
          id={idCampo}
          value={richiesta}
          maxLength={300}
          enterKeyHint="send"
          disabled={inAttesa}
          placeholder="es. qualcosa di leggero per stasera"
          onChange={(e) => onRichiesta(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && chiedi(Boolean(idee))}
          className="min-h-11 rounded-[10px] border-[1.5px] border-input bg-background px-3 text-base outline-none focus-visible:border-ring"
        />
      </div>

      {bloccato && (
        <p role="status" className="rounded-xl bg-secondary px-3.5 py-3 text-sm text-muted-foreground">
          <strong className="text-foreground">Tetto di spesa IA raggiunto</strong> ({formattaEuro(tetto.spesaEur)} questo mese): le idee tornano disponibili {tetto.riapre}. La ricerca
          nel ricettario funziona come sempre.
        </p>
      )}

      {inAttesa ? (
        <p role="status" className="flex items-center gap-3 rounded-xl bg-secondary px-3.5 py-4 text-[15px]">
          <span aria-hidden className="size-5 shrink-0 animate-spin rounded-full border-[3px] border-input border-t-primary" />
          <span>
            <strong className="font-semibold">Sto pensando a qualche idea…</strong>
            <span className="block text-sm text-muted-foreground">Di solito ci vogliono 10–20 secondi.</span>
          </span>
        </p>
      ) : (
        idee && (
          <>
            <ul className="grid gap-2 lg:grid-cols-2">
              {idee.idee.map((idea, n) => (
                <li key={`${idee.id}-${n}`}>
                  <Link href={`/idee/${idee.id}/${n}`} className="flex h-full items-center gap-2.5 rounded-xl border bg-background p-3 hover:border-primary">
                    <span className="flex flex-1 flex-col gap-0.5">
                      <span className="font-heading text-lg leading-snug font-semibold">{idea.titolo}</span>
                      <span className="text-sm text-foreground/80">{idea.descrizione}</span>
                      <span className="text-[13px] text-muted-foreground">{[NOMI_PORTATE[idea.portata], formattaMinuti(idea.tempoTotaleMin)].join(" · ")}</span>
                    </span>
                    <ChevronRight aria-hidden className="size-4.5 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-[13px] text-muted-foreground">Tocca un&apos;idea per avere la ricetta completa. Restano in «Idee recenti» per 7 giorni.</p>
          </>
        )
      )}

      {errore && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
          {errore}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {idee ? (
          <button
            type="button"
            disabled={bloccato || inAttesa}
            onClick={() => chiedi(true)}
            className="min-h-12 flex-1 rounded-full border-[1.5px] border-primary px-5 text-base font-semibold text-primary disabled:border-input disabled:text-muted-foreground md:flex-none"
          >
            Altre idee
          </button>
        ) : (
          <button
            type="button"
            disabled={bloccato || inAttesa}
            onClick={() => chiedi(false)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-base font-semibold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground md:w-auto"
          >
            <Sparkles aria-hidden className="size-4.5" />
            Proponimi qualcosa di nuovo
          </button>
        )}
        {linkRecenti}
      </div>

      {!bloccato && <RigaCosto tetto={tetto} />}
    </section>
  );
}
