"use client";

import Link from "next/link";
import { useState } from "react";
import { leggiLinkAzione } from "@/app/(app)/aggiungi/azioni";
import { Revisione } from "@/components/revisione/revisione";
import type { ElencoPerRevisione } from "@/domain/suggerimenti";
import type { EsitoLink } from "@/import/leggi-link";
import { AttesaIA } from "./attesa-ia";
import { Intestazione, RigaCosto, type TettoVisibile } from "./inserimento-testo";

/** "Incolla link" [RF-10, CA-09, D94, D96]: pagina → revisione precompilata con il link d'origine. */
export function InserimentoLink({ elenco, tagUsati, tetto }: { elenco: ElencoPerRevisione; tagUsati: { nome: string; ricette: number }[]; tetto: TettoVisibile }) {
  const [indirizzo, setIndirizzo] = useState("");
  const [inCorso, setInCorso] = useState(false);
  const [esito, setEsito] = useState<EsitoLink | null>(null);

  if (esito?.ok)
    return (
      <Revisione
        iniziale={esito.ricetta}
        modo={{ tipo: "nuova", origine: "web", linkOrigine: esito.link, ricettaDiPartenzaId: null }}
        elenco={elenco}
        tagUsati={tagUsati}
        indietro="/aggiungi"
        proposte={esito.proposte}
        avviso={
          esito.senzaIA
            ? `Preparata senza IA dai dati della pagina ${esito.sito} (l'IA non è disponibile): controlla ogni riga, in particolare quantità, ingredienti e portata. Il link resterà con la ricetta.`
            : `Preparata dall'IA dalla pagina ${esito.sito}: controlla quantità e ingredienti prima di salvare. Il link resterà con la ricetta.`
        }
      />
    );

  async function leggi() {
    setInCorso(true);
    const r = await leggiLinkAzione(indirizzo).catch(
      (): EsitoLink => ({ ok: false, motivo: "non_disponibile", messaggio: "La richiesta non è arrivata al server. Controlla la connessione e riprova." }),
    );
    setEsito(r);
    setInCorso(false);
  }

  const errore = esito && !esito.ok ? esito : null;
  const versoTesto = `/aggiungi/testo${errore?.link ? `?fonte=${encodeURIComponent(errore.link)}` : ""}`;

  return (
    <div className="flex min-h-dvh flex-col">
      <Intestazione titolo="Incolla link" />
      {inCorso ? (
        <AttesaIA tappe={["Pagina richiesta", "Leggo la pagina e riconosco la ricetta", "Preparo la revisione"]} />
      ) : (
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            Il link di una pagina con una ricetta. Leggo la pagina e preparo la revisione; il link resta salvato con la ricetta.
          </p>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="indirizzo-pagina" className="text-sm font-semibold text-muted-foreground">
              Indirizzo della pagina
            </label>
            <input
              id="indirizzo-pagina"
              type="url"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              value={indirizzo}
              placeholder="https://…"
              aria-invalid={!!errore || undefined}
              onChange={(e) => setIndirizzo(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && indirizzo.trim() && tetto.livello !== "bloccato" && leggi()}
              className="min-h-12.5 rounded-xl border-[1.5px] border-input bg-card px-3 text-base focus-visible:border-primary focus-visible:outline-none aria-invalid:border-destructive"
            />
          </div>

          {errore && (
            <div role="alert" className="flex flex-col gap-2.5 rounded-2xl border border-destructive/40 bg-destructive/10 p-3.5">
              <p className="text-base font-semibold text-destructive">{errore.motivo === "social" ? "Copia la didascalia del post" : "Non riesco a leggere questa pagina"}</p>
              <p className="text-[15px] leading-snug">{errore.messaggio}</p>
              <div className="flex flex-wrap gap-2">
                {errore.motivo !== "social" && errore.motivo !== "tetto_raggiunto" && (
                  <button type="button" onClick={leggi} className="min-h-11 rounded-full border-[1.5px] border-primary px-4 text-[15px] font-semibold text-primary">
                    Riprova
                  </button>
                )}
                <Link href={versoTesto} className="flex min-h-11 items-center rounded-full border-[1.5px] border-input px-4 text-[15px] font-semibold">
                  {errore.motivo === "social" ? "Incolla la didascalia" : "Incolla testo"}
                </Link>
                {errore.motivo === "tetto_raggiunto" && (
                  <Link href="/aggiungi/manuale" className="flex min-h-11 items-center rounded-full border-[1.5px] border-input px-4 text-[15px] font-semibold">
                    Compila a mano
                  </Link>
                )}
              </div>
            </div>
          )}

          <span className="flex-1" />
          <RigaCosto tetto={tetto} />
          <button
            type="button"
            disabled={tetto.livello === "bloccato" || !indirizzo.trim()}
            onClick={leggi}
            className="min-h-13.5 rounded-full bg-primary text-[17px] font-semibold text-primary-foreground disabled:opacity-50"
          >
            Leggi la pagina
          </button>
        </main>
      )}
    </div>
  );
}
