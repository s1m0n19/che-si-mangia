"use client";

import { LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { proponiSostituzioniAzione, type EsitoSostituzioni } from "@/app/(app)/ricette/[id]/azioni";
import { RigaCosto, type TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { Foglio } from "@/components/foglio";
import type { Restrizione } from "@/domain/ricerca";

export interface DatiSostituzioni {
  id: number;
  titolo: string;
  tetto: TettoVisibile;
}

/**
 * "Non ce l'ho" su un ingrediente (fase 8): l'IA propone 2–3 alternative per le persone scelte.
 * È un consiglio per questa volta: la ricetta non cambia (per salvarla diversa c'è "Chiedi una variante").
 */
export function NonCeLho({
  dati,
  indice,
  nome,
  quantita,
  persone,
  restrizioni,
  discreto = false,
}: {
  dati: DatiSostituzioni;
  indice: number;
  nome: string;
  quantita: string;
  persone: number;
  restrizioni: Restrizione[];
  /** Pulsante meno evidente (pagina ricetta); la modalità cucina usa quello pieno. */
  discreto?: boolean;
}) {
  const [aperto, setAperto] = useState(false);
  const [esito, setEsito] = useState<EsitoSostituzioni | null>(null);
  const [tetto, setTetto] = useState(dati.tetto);
  const [inCorso, avvia] = useTransition();
  const bloccato = tetto.livello === "bloccato";

  function chiedi() {
    setEsito(null);
    avvia(async () => {
      const r = await proponiSostituzioniAzione({ id: dati.id, indice, persone, restrizioni }).catch(
        (): EsitoSostituzioni => ({ ok: false, messaggio: "Non riesco a raggiungere il servizio: controlla la connessione." }),
      );
      if (!r.ok && r.tetto) setTetto(r.tetto);
      setEsito(r);
    });
  }

  function apri() {
    setAperto(true);
    if (!bloccato && !esito?.ok) chiedi();
  }

  return (
    <>
      <button type="button" onClick={apri} aria-label={`Non ho ${nome}: chiedi con cosa sostituirlo`} className={
          discreto
            ? "min-h-11 shrink-0 rounded-lg px-2 text-[13px] text-muted-foreground underline decoration-input decoration-dotted underline-offset-4 hover:text-primary hover:decoration-primary"
            : "min-h-11 shrink-0 rounded-lg px-2 text-[13px] font-semibold text-primary hover:bg-primary/10"
        }>
        non ce l&apos;ho
      </button>
      {aperto && (
        <Foglio sopra={`Non ce l'ho · ${dati.titolo}`} titolo={`Al posto di ${nome}${quantita ? ` (${quantita})` : ""}`} onChiudi={() => setAperto(false)}>
          {bloccato ? (
            <RigaCosto tetto={tetto} />
          ) : inCorso ? (
            <p role="status" className="flex items-center gap-3 rounded-xl bg-secondary px-4 py-5 text-[15px]">
              <LoaderCircle aria-hidden className="size-5 animate-spin text-primary" />
              Cerco con cosa sostituirlo… di solito bastano 5–10 secondi.
            </p>
          ) : esito && !esito.ok ? (
            <div className="flex flex-col gap-3">
              <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
                {esito.messaggio}
              </p>
              <button type="button" onClick={chiedi} className="min-h-12 rounded-full border-[1.5px] border-primary font-semibold text-primary">
                Riprova
              </button>
            </div>
          ) : esito?.ok ? (
            <ul className="flex flex-col gap-2.5" aria-live="polite">
              {esito.alternative.map((a, i) => (
                <li key={i} className="flex flex-col gap-1 rounded-2xl border bg-background px-3.5 py-3">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-heading text-[19px] font-semibold">{a.ingrediente}</span>
                    <span className="text-[15px] font-semibold text-primary">{a.dose}</span>
                    {a.inBase && <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold">in base fissa</span>}
                  </span>
                  <span className="text-sm leading-snug text-muted-foreground">{a.nota}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {!bloccato && (
            <p className="text-[13px] text-muted-foreground">
              Un consiglio per questa volta: la ricetta non cambia. Per salvarla così, usa «Chiedi una variante». Costa circa un centesimo.
            </p>
          )}
          <button type="button" onClick={() => setAperto(false)} className="min-h-13 rounded-full border-[1.5px] border-input font-semibold">
            Chiudi
          </button>
        </Foglio>
      )}
    </>
  );
}
