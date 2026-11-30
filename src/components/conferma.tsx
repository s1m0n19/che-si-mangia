"use client";

import { useEffect, useRef } from "react";

/**
 * Richiesta di conferma nella pagina (con il <dialog> nativo): per uscire senza salvare,
 * eliminare una ricetta e simili. Va montata solo quando serve.
 */
export function Conferma({
  titolo,
  testo,
  conferma,
  annulla = "Annulla",
  pericolosa = false,
  inCorso = false,
  onConferma,
  onChiudi,
}: {
  titolo: string;
  testo?: string;
  conferma: string;
  annulla?: string;
  pericolosa?: boolean;
  inCorso?: boolean;
  onConferma: () => void;
  onChiudi: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialogo.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="conferma-titolo"
      onClose={onChiudi}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-card p-6 text-foreground shadow-2xl backdrop:bg-foreground/45"
    >
      <h2 id="conferma-titolo" className="text-[22px] font-semibold">
        {titolo}
      </h2>
      {testo && <p className="mt-2 text-base text-muted-foreground">{testo}</p>}
      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          disabled={inCorso}
          onClick={onConferma}
          className={
            pericolosa
              ? "min-h-12 rounded-full bg-destructive text-base font-semibold text-primary-foreground disabled:opacity-60"
              : "min-h-12 rounded-full bg-primary text-base font-semibold text-primary-foreground disabled:opacity-60"
          }
        >
          {conferma}
        </button>
        <button
          type="button"
          autoFocus
          onClick={() => dialogo.current?.close()}
          className="min-h-12 rounded-full border-[1.5px] border-input text-base font-semibold"
        >
          {annulla}
        </button>
      </div>
    </dialog>
  );
}
