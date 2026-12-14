"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { GIORNI_RINVIO_PROMEMORIA } from "@/domain/esportazione";

const CHIAVE = "che-si-mangia:promemoria-copia";
const nessunAbbonamento = () => () => {};

/** Il promemoria è stato rinviato e il rinvio non è ancora scaduto. */
function rinviato(): boolean {
  try {
    return (Number(localStorage.getItem(CHIAVE)) || 0) > Date.now();
  } catch {
    return false;
  }
}

/**
 * Promemoria della copia di sicurezza nella home [RF-73]: il server decide se la copia è vecchia;
 * "Più tardi" lo nasconde per una settimana su questo dispositivo. Compare solo nel browser.
 */
export function PromemoriaCopia({ testo }: { testo: string }) {
  const stato = useSyncExternalStore(nessunAbbonamento, () => (rinviato() ? "rinviato" : "visibile"), () => "server");
  const [nascosto, setNascosto] = useState(false);
  if (stato !== "visibile" || nascosto) return null;

  function piuTardi() {
    try {
      localStorage.setItem(CHIAVE, String(Date.now() + GIORNI_RINVIO_PROMEMORIA * 24 * 60 * 60 * 1000));
    } catch {
      // Senza memoria locale il rinvio vale solo per questa visita.
    }
    setNascosto(true);
  }

  return (
    <aside aria-label="Promemoria della copia di sicurezza" className="flex flex-col gap-2.5 rounded-2xl border-[1.5px] border-dashed border-primary/45 bg-card px-4 py-3.5">
      <div className="flex items-start gap-3">
        <Download aria-hidden className="mt-0.5 size-5.5 shrink-0 text-primary" strokeWidth={1.8} />
        <p className="flex flex-1 flex-col gap-0.5">
          <span className="text-base font-semibold">Fai una copia di sicurezza</span>
          <span className="text-sm leading-snug text-muted-foreground">{testo}</span>
        </p>
      </div>
      <div className="flex justify-end gap-2.5">
        <button type="button" onClick={piuTardi} className="min-h-11 rounded-full px-3.5 text-[15px] font-semibold text-muted-foreground hover:bg-secondary">
          Più tardi
        </button>
        <Link href="/impostazioni/export" className="flex min-h-11 items-center rounded-full bg-primary px-4.5 text-[15px] font-semibold text-primary-foreground hover:opacity-95">
          Esporta ora
        </Link>
      </div>
    </aside>
  );
}
