"use client";

import { Check, ShoppingCart } from "lucide-react";
import { useState, useTransition } from "react";
import { aggiungiMancantiAzione } from "@/app/(app)/spesa/azioni";
import { useModoOffline } from "@/components/offline/contesto";

/** "In lista": mette i mancanti di una ricetta trovata nella lista della spesa, per le persone della ricerca. */
export function InLista({ id, persone, varianti, nomi }: { id: number; persone: number | null; varianti: number[]; nomi: string[] }) {
  const [stato, setStato] = useState<"pronto" | "fatto" | "errore">("pronto");
  const [inCorso, avvia] = useTransition();
  if (useModoOffline()) return null;

  if (stato === "fatto")
    return (
      <span role="status" className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 text-sm font-semibold text-foreground/80">
        <Check aria-hidden className="size-4" strokeWidth={2.4} />
        Nella lista
      </span>
    );
  return (
    <button
      type="button"
      disabled={inCorso}
      aria-label={`Metti ${nomi.join(", ")} nella lista della spesa`}
      onClick={() =>
        avvia(async () => {
          const esito = await aggiungiMancantiAzione({ id, persone, varianti }).catch(() => ({ ok: false as const }));
          setStato(esito.ok ? "fatto" : "errore");
        })
      }
      className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-input px-3 text-sm font-semibold text-primary hover:bg-secondary disabled:opacity-60"
    >
      <ShoppingCart aria-hidden className="size-4.5" />
      {stato === "errore" ? "Riprova" : "In lista"}
    </button>
  );
}
