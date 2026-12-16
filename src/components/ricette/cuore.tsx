"use client";

import { Heart } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { impostaPreferitoAzione } from "@/app/(app)/ricette/azioni";
import { useModoOffline } from "@/components/offline/contesto";
import { cn } from "@/lib/utils";

/** Cuore delle preferite [RF-04]: cambia subito, poi salva. */
export function Cuore({ id, preferito, titolo, grande = false }: { id: number; preferito: boolean; titolo: string; grande?: boolean }) {
  const [valore, impostaOttimista] = useOptimistic(preferito);
  const [, avvia] = useTransition();
  // Senza rete le preferite non si cambiano: resta solo il segno (fase 10).
  if (useModoOffline())
    return preferito ? (
      <span role="img" aria-label="Preferita" className={cn("flex shrink-0 items-center justify-center text-primary", grande ? "size-12" : "size-11")}>
        <Heart aria-hidden className={grande ? "size-6.5" : "size-5.5"} fill="currentColor" strokeWidth={1.8} />
      </span>
    ) : null;
  return (
    <button
      type="button"
      aria-pressed={valore}
      aria-label={valore ? `Togli ${titolo} dalle preferite` : `Aggiungi ${titolo} alle preferite`}
      onClick={() =>
        avvia(async () => {
          impostaOttimista(!valore);
          await impostaPreferitoAzione(id, !valore);
        })
      }
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary/10",
        grande ? "size-12" : "size-11",
      )}
    >
      <Heart aria-hidden className={grande ? "size-6.5" : "size-5.5"} fill={valore ? "currentColor" : "none"} strokeWidth={1.8} />
    </button>
  );
}
