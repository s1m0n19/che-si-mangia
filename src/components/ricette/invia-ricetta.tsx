"use client";

import { Share } from "lucide-react";
import { useState } from "react";
import { testoRicetta } from "@/domain/condivisione";
import type { Ricetta } from "@/domain/ricetta";
import { condividiTesto } from "@/lib/condividi";
import { usePersone } from "./corpo-ricetta";

/**
 * Invia la ricetta come testo [RF-74, D41] con la condivisione del dispositivo, per le persone scelte
 * nella pagina; se il browser non la offre, il testo va negli appunti.
 */
export function InviaRicetta({ ricetta }: { ricetta: Ricetta }) {
  const [persone] = usePersone(ricetta.porzioni);
  const [avviso, setAvviso] = useState<string | null>(null);

  function mostra(testo: string) {
    setAvviso(testo);
    setTimeout(() => setAvviso(null), 2500);
  }

  async function invia() {
    const esito = await condividiTesto(ricetta.titolo, testoRicetta(ricetta, persone));
    if (esito === "copiato") mostra("Ricetta copiata");
    if (esito === "errore") mostra("Non riesco a copiare la ricetta");
  }

  return (
    <span className="relative">
      <button
        type="button"
        onClick={invia}
        aria-label="Invia la ricetta"
        title="Invia la ricetta"
        className="flex size-12 items-center justify-center rounded-full text-primary hover:bg-primary/10"
      >
        <Share aria-hidden className="size-6" strokeWidth={1.9} />
      </button>
      <span role="status" aria-live="polite" className={avviso ? "absolute top-full right-0 z-10 mt-1 rounded-lg bg-foreground px-3 py-1.5 text-sm whitespace-nowrap text-background shadow-md" : "sr-only"}>
        {avviso}
      </span>
    </span>
  );
}
