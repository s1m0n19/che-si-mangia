"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { eliminaRicettaAzione } from "@/app/(app)/ricette/azioni";
import { Conferma } from "@/components/conferma";

/** "Elimina" con conferma nella pagina. */
export function EliminaRicetta({ id, titolo }: { id: number; titolo: string }) {
  const [chiedi, setChiedi] = useState(false);
  const [inCorso, avvia] = useTransition();
  return (
    <>
      <button type="button" onClick={() => setChiedi(true)} className="flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-primary">
        <Trash2 aria-hidden className="size-4.5" />
        Elimina ricetta
      </button>
      {chiedi && (
        <Conferma
          titolo={`Eliminare «${titolo}»?`}
          testo="Non si può annullare."
          conferma={inCorso ? "Elimino…" : "Elimina"}
          pericolosa
          inCorso={inCorso}
          onConferma={() => avvia(() => eliminaRicettaAzione(id))}
          onChiudi={() => setChiedi(false)}
        />
      )}
    </>
  );
}
