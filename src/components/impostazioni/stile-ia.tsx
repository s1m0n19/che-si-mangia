"use client";

import { useState, useTransition } from "react";
import { salvaStileCucinaAzione, salvaTettoAzione } from "@/app/(app)/impostazioni/stile-ia/azioni";
import { cn } from "@/lib/utils";

/** Testo sullo stile di cucina, letto dall'IA a ogni idea e variante [RF-61, D35]. */
export function CampoStile({ iniziale }: { iniziale: string }) {
  const [testo, setTesto] = useState(iniziale);
  const [salvato, setSalvato] = useState(iniziale);
  const [esito, setEsito] = useState<"salvato" | "errore" | null>(null);
  const [inCorso, avvia] = useTransition();
  const modificato = testo.trim() !== salvato.trim();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="stile-cucina" className="sr-only">
        Il tuo stile di cucina
      </label>
      <textarea
        id="stile-cucina"
        rows={5}
        maxLength={2000}
        value={testo}
        placeholder="Es. cucina di casa, poco burro e tanto olio; ai bambini non piace il piccante; in settimana piatti sotto i 40 minuti."
        onChange={(e) => {
          setTesto(e.target.value);
          setEsito(null);
        }}
        className="field-sizing-content min-h-32 resize-none rounded-xl border-[1.5px] border-input bg-card p-3 text-base leading-relaxed focus-visible:border-primary focus-visible:outline-none"
      />
      <div className="flex items-center justify-end gap-3">
        <span aria-live="polite" className={cn("text-sm", esito === "errore" ? "text-destructive" : "text-muted-foreground")}>
          {esito === "salvato" ? "Salvato" : esito === "errore" ? "Non sono riuscito a salvare" : ""}
        </span>
        <button
          type="button"
          disabled={!modificato || inCorso}
          onClick={() =>
            avvia(async () => {
              const ok = await salvaStileCucinaAzione(testo);
              setEsito(ok ? "salvato" : "errore");
              if (ok) setSalvato(testo);
            })
          }
          className="min-h-11 rounded-full bg-primary px-5 text-[15px] font-semibold text-primary-foreground disabled:opacity-50"
        >
          {inCorso ? "Salvo…" : "Salva"}
        </button>
      </div>
    </div>
  );
}

/** Tetto mensile in euro, 0–20 a passi di 1 € [D99]: si salva a ogni tocco. */
export function CampoTetto({ iniziale, massimo }: { iniziale: number; massimo: number }) {
  const [tetto, setTetto] = useState(iniziale);
  const [errore, setErrore] = useState(false);
  const [, avvia] = useTransition();
  function cambia(n: number) {
    setTetto(n);
    avvia(async () => setErrore(!(await salvaTettoAzione(n))));
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label="Tetto di spesa mensile" className="flex items-center gap-1 rounded-full border-[1.5px] border-input p-1">
        <button type="button" aria-label="Diminuisci il tetto" disabled={tetto <= 0} onClick={() => cambia(tetto - 1)} className="size-11 rounded-full bg-secondary text-[22px] disabled:opacity-40">
          −
        </button>
        <output aria-live="polite" className="min-w-16 text-center text-[19px] font-semibold">
          {tetto} €
        </output>
        <button type="button" aria-label="Aumenta il tetto" disabled={tetto >= massimo} onClick={() => cambia(tetto + 1)} className="size-11 rounded-full bg-primary text-[22px] text-primary-foreground disabled:opacity-40">
          +
        </button>
      </div>
      <span className={cn("text-[13px]", errore ? "text-destructive" : "text-muted-foreground")}>
        {errore ? "Non sono riuscito a salvare il tetto" : tetto === 0 ? "Con il tetto a zero le funzioni IA restano spente" : `a passi di 1 €, da 0 a ${massimo} €`}
      </span>
    </div>
  );
}
