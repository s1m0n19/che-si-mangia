"use client";

import { Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { creaVarianteAzione, type EsitoVariante } from "@/app/(app)/ricette/[id]/azioni";
import type { TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { Foglio } from "@/components/foglio";
import { formattaEuro } from "@/domain/tetto";
import { cn } from "@/lib/utils";

/** Suggerimenti rapidi [RF-34]: toccandoli si aggiungono (o tolgono) dalla richiesta. */
const SUGGERIMENTI = ["vegetariana", "per 8", "senza glutine", "con quello che ho"];

export const chiaveVariante = (id: number) => `che-si-mangia:variante:${id}`;
export type VariantePronta = Extract<EsitoVariante, { ok: true }> & { richiesta: string };

function alterna(testo: string, s: string): string {
  const parti = testo.split(",").map((x) => x.trim()).filter(Boolean);
  const presente = parti.some((p) => p.toLocaleLowerCase("it") === s);
  return (presente ? parti.filter((p) => p.toLocaleLowerCase("it") !== s) : [...parti, s]).join(", ");
}

/**
 * "Chiedi una variante" [RF-34, CA-11]: richiesta a parole con suggerimenti rapidi; la variante pronta
 * passa alla revisione (nella memoria della scheda del browser, così ricaricando non si paga di nuovo).
 */
export function ChiediVariante({ id, titolo, tetto: tettoIniziale }: { id: number; titolo: string; tetto: TettoVisibile }) {
  const router = useRouter();
  const idCampo = useId();
  const [aperto, setAperto] = useState(false);
  const [richiesta, setRichiesta] = useState("");
  const [errore, setErrore] = useState<string | null>(null);
  const [tetto, setTetto] = useState(tettoIniziale);
  const [inAttesa, avvia] = useTransition();
  const bloccato = tetto.livello === "bloccato";

  const prepara = () =>
    avvia(async () => {
      setErrore(null);
      const esito = await creaVarianteAzione({ id, richiesta });
      if (!esito.ok) {
        if (esito.tetto) setTetto(esito.tetto);
        return setErrore(esito.messaggio);
      }
      try {
        sessionStorage.setItem(chiaveVariante(id), JSON.stringify({ ...esito, richiesta } satisfies VariantePronta));
      } catch {
        return setErrore("Il browser non permette di conservare la variante: controlla che non sia in modalità privata.");
      }
      router.push(`/ricette/${id}/variante`);
    });

  return (
    <>
      <button
        type="button"
        onClick={() => setAperto(true)}
        className="flex min-h-12 items-center gap-2 rounded-full border-[1.5px] border-input px-5 font-semibold hover:border-primary"
      >
        <Sparkles aria-hidden className="size-4.5 text-primary" />
        Chiedi una variante
      </button>
      {aperto && (
        <Foglio sopra="Chiedi una variante" titolo={titolo} onChiudi={() => !inAttesa && setAperto(false)}>
          {bloccato ? (
            <p role="status" className="rounded-xl bg-secondary px-3.5 py-3 text-sm text-muted-foreground">
              <strong className="text-foreground">Tetto di spesa IA raggiunto</strong> ({formattaEuro(tetto.spesaEur)} questo mese): le varianti tornano disponibili {tetto.riapre}. Intanto
              puoi modificare la ricetta a mano.
            </p>
          ) : inAttesa ? (
            <p role="status" className="flex items-center gap-3 rounded-xl bg-secondary px-3.5 py-4 text-[15px]">
              <span aria-hidden className="size-5 shrink-0 animate-spin rounded-full border-[3px] border-input border-t-primary" />
              <span>
                <strong className="font-semibold">Sto preparando la variante…</strong>
                <span className="block text-sm text-muted-foreground">Di solito ci vogliono 20–40 secondi; poi si apre la revisione.</span>
              </span>
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {SUGGERIMENTI.map((s) => {
                  const attivo = richiesta.split(",").some((p) => p.trim().toLocaleLowerCase("it") === s);
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={attivo}
                      onClick={() => setRichiesta(alterna(richiesta, s))}
                      className={cn(
                        "min-h-10 rounded-full border-[1.5px] px-3.5 text-[15px]",
                        attivo ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input hover:border-primary",
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={idCampo} className="text-sm font-semibold text-muted-foreground">
                  Cosa vuoi cambiare?
                </label>
                <textarea
                  id={idCampo}
                  rows={3}
                  maxLength={500}
                  value={richiesta}
                  placeholder="es. al posto del guanciale usa la pancetta affumicata"
                  onChange={(e) => setRichiesta(e.target.value)}
                  className="resize-none rounded-xl border-[1.5px] border-input bg-background px-3 py-2.5 text-base leading-snug outline-none focus-visible:border-ring"
                />
              </div>
              {errore && (
                <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
                  {errore}
                </p>
              )}
              <p className="text-[13px] text-muted-foreground">
                La variante si apre in revisione: poi scegli «Aggiorna questa» o «Salva come nuova». Costa circa un centesimo
                {tetto.livello === "avviso" ? ` · hai usato ${formattaEuro(tetto.spesaEur)} dei ${formattaEuro(tetto.tettoEur)} del mese` : ""}.
              </p>
            </>
          )}
          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={inAttesa}
              onClick={() => setAperto(false)}
              className="min-h-13 flex-1 rounded-full border-[1.5px] border-input text-base font-semibold disabled:opacity-50"
            >
              {bloccato ? "Chiudi" : "Annulla"}
            </button>
            {!bloccato && (
              <button
                type="button"
                disabled={inAttesa || richiesta.trim().length < 3}
                onClick={prepara}
                className="min-h-13 flex-[1.6] rounded-full bg-primary text-base font-semibold text-primary-foreground disabled:opacity-50"
              >
                Prepara la variante
              </button>
            )}
          </div>
        </Foglio>
      )}
    </>
  );
}
