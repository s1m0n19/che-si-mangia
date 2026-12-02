"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Foglio dal basso su telefono, finestra centrata da tablet in su (<dialog> nativo).
 * Va montato solo quando serve; `chiudi` arriva ai figli per i pulsanti interni.
 */
export function Foglio({
  titolo,
  sopra,
  descrizione,
  children,
  onChiudi,
  className,
}: {
  titolo: string;
  sopra?: string;
  descrizione?: string;
  children: ReactNode;
  onChiudi: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="foglio-titolo"
      onClose={onChiudi}
      className={cn(
        "m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-3xl bg-card p-0 text-foreground shadow-2xl backdrop:bg-foreground/45 md:m-auto md:max-w-lg md:rounded-3xl",
        className,
      )}
    >
      <div className="flex flex-col gap-4 px-5 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:p-6">
        <span aria-hidden className="h-1.5 w-10 self-center rounded-full bg-input md:hidden" />
        <header className="flex flex-col gap-1">
          {sopra && <p className="text-[13px] tracking-[0.12em] text-muted-foreground uppercase">{sopra}</p>}
          <h2 id="foglio-titolo" className="text-2xl font-semibold">
            {titolo}
          </h2>
          {descrizione && <p className="text-sm leading-snug text-muted-foreground">{descrizione}</p>}
        </header>
        {children}
      </div>
    </dialog>
  );
}
