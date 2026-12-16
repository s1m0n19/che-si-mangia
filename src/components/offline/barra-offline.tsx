"use client";

import { WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";
import { etaCopia } from "@/domain/offline";
import { dataCopia } from "@/lib/offline";

function abbonati(avvisa: () => void) {
  window.addEventListener("online", avvisa);
  window.addEventListener("offline", avvisa);
  return () => {
    window.removeEventListener("online", avvisa);
    window.removeEventListener("offline", avvisa);
  };
}

/**
 * Barra "Senza rete" (fase 10): compare quando il dispositivo è offline (o sempre, nell'app offline)
 * e dice quanto è recente la copia delle ricette.
 */
export function BarraOffline({ sempre = false }: { sempre?: boolean }) {
  const online = useSyncExternalStore(abbonati, () => navigator.onLine, () => true);
  const aggiornata = useSyncExternalStore(abbonati, dataCopia, () => null);
  if (online && !sempre) return null;
  return (
    <div role="status" className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-foreground px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-[13px] font-semibold text-background">
      <WifiOff aria-hidden className="size-4 shrink-0" />
      <span>Senza rete{aggiornata ? ` · ${etaCopia(aggiornata, new Date())}` : ""}</span>
      {sempre && (
        <button type="button" onClick={() => location.reload()} className="ml-1 min-h-8 rounded-full border border-background/50 px-2.5 text-[12px]">
          Riprova
        </button>
      )}
    </div>
  );
}
