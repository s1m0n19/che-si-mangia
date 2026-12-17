import type { ReactNode } from "react";
import { NOMI_PORTATE } from "@/domain/formato";
import type { Ricetta } from "@/domain/ricetta";
import { DatiRicetta } from "./dati-ricetta";

/**
 * Intestazione della pagina ricetta: in alto il ritorno e le azioni (condividi, preferita), così il
 * titolo ha tutta la larghezza; sopra il titolo la portata; sotto il riepilogo e i tag, discreti.
 * Usata anche dalla ricetta generata e dall'app offline.
 */
export function IntestazioneRicetta({ ricetta: r, indietro, azioni }: { ricetta: Ricetta; indietro: ReactNode; azioni?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4">
      <div className="flex min-h-12 items-center justify-between gap-2">
        {indietro}
        {azioni && <div className="-mr-2 flex items-center">{azioni}</div>}
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-[13px] font-semibold tracking-[0.14em] text-primary uppercase">{NOMI_PORTATE[r.portata]}</p>
        <h1 className="text-[34px] leading-[1.08] font-semibold text-balance sm:text-[40px] lg:text-[46px]">{r.titolo}</h1>
      </div>
      <DatiRicetta ricetta={r} />
      {r.tag.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Tag">
          {r.tag.map((t) => (
            <li key={t} className="rounded-full border border-input px-2.5 py-0.5 text-[13px] text-muted-foreground">
              {t}
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
