"use client";

import { Heart, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Foglio } from "@/components/foglio";
import { ControlliAttrezzi, ControlliDifficolta, etichettaDifficoltaAttrezzi } from "@/components/ricerca/controlli";
import { filtraRicette, NESSUN_FILTRO, type FiltriArchivio, type VoceArchivio } from "@/domain/filtri";
import { formattaMinuti, NOMI_PORTATE } from "@/domain/formato";
import { PORTATE } from "@/domain/ricetta";
import { cn } from "@/lib/utils";
import { Cuore } from "./cuore";

const chip = "flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] px-3.5 text-[15px] whitespace-nowrap";
const chipAttivo = "border-primary bg-primary font-semibold text-primary-foreground";
const chipSpento = "border-input hover:border-primary";

/** Lista compatta dell'archivio con ricerca per nome e filtri rapidi [D45, RF-04]. */
export function ElencoRicette({ ricette, tag }: { ricette: VoceArchivio[]; tag: string[] }) {
  const [filtri, setFiltri] = useState<FiltriArchivio>(NESSUN_FILTRO);
  const visibili = useMemo(() => filtraRicette(ricette, filtri), [ricette, filtri]);
  const cambia = (p: Partial<FiltriArchivio>) => setFiltri((f) => ({ ...f, ...p }));
  const filtrato = JSON.stringify(filtri) !== JSON.stringify(NESSUN_FILTRO);
  const [foglio, setFoglio] = useState(false);
  const etichettaAttrezzi = etichettaDifficoltaAttrezzi(filtri.difficoltaMax, filtri.senzaAttrezzi);

  if (ricette.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl border bg-card p-6">
        <p className="text-lg">L&apos;archivio è ancora vuoto.</p>
        <Link href="/aggiungi" className="flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground">
          <Plus aria-hidden className="size-5" />
          Aggiungi la prima ricetta
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
        <label htmlFor="cerca-ricetta" className="sr-only">
          Cerca per nome
        </label>
        <input
          id="cerca-ricetta"
          type="search"
          value={filtri.testo}
          placeholder="Cerca per nome"
          onChange={(e) => cambia({ testo: e.target.value })}
          className="min-h-12 w-full rounded-xl border-[1.5px] border-input bg-card pr-3 pl-11 text-base placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:outline-none"
        />
      </div>

      <div role="group" aria-label="Filtri" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <button
          type="button"
          aria-pressed={filtri.soloPreferiti}
          onClick={() => cambia({ soloPreferiti: !filtri.soloPreferiti })}
          className={cn(chip, filtri.soloPreferiti ? chipAttivo : chipSpento)}
        >
          <Heart aria-hidden className="size-4" fill={filtri.soloPreferiti ? "currentColor" : "none"} />
          Preferite
        </button>
        {PORTATE.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={filtri.portata === p}
            onClick={() => cambia({ portata: filtri.portata === p ? null : p })}
            className={cn(chip, filtri.portata === p ? chipAttivo : chipSpento)}
          >
            {NOMI_PORTATE[p]}
          </button>
        ))}
        <button type="button" onClick={() => setFoglio(true)} className={cn(chip, etichettaAttrezzi ? chipAttivo : chipSpento, "max-w-64 truncate")}>
          {etichettaAttrezzi ?? "Difficoltà e attrezzi"}
        </button>
        {tag.length > 0 && (
          <select
            aria-label="Tag"
            value={filtri.tag ?? ""}
            onChange={(e) => cambia({ tag: e.target.value || null })}
            className={cn(chip, "bg-transparent pr-2", filtri.tag ? chipAttivo : chipSpento)}
          >
            <option value="">Tutti i tag</option>
            {tag.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex min-h-6 items-center justify-between text-sm text-muted-foreground" aria-live="polite">
        <span>
          {visibili.length} {visibili.length === 1 ? "ricetta" : "ricette"}
          {filtrato && ` su ${ricette.length}`}
        </span>
        {filtrato && (
          <button type="button" onClick={() => setFiltri(NESSUN_FILTRO)} className="flex min-h-11 items-center gap-1 font-semibold text-primary">
            <X aria-hidden className="size-4" />
            Togli i filtri
          </button>
        )}
      </div>

      {visibili.length === 0 ? (
        <p className="rounded-2xl border bg-card p-5 text-base">Nessuna ricetta con questi filtri.</p>
      ) : (
        <ul className="flex flex-col">
          {visibili.map((r, i) => (
            <li key={r.id} className={cn("flex items-center gap-2", i < visibili.length - 1 && "border-b border-dashed border-input")}>
              <Link href={`/ricette/${r.id}`} className="flex min-h-16 flex-1 flex-col justify-center gap-0.5 py-2.5">
                <span className="font-heading text-lg leading-snug">{r.titolo}</span>
                <span className="text-sm text-muted-foreground">
                  {[NOMI_PORTATE[r.portata], formattaMinuti(r.tempoTotaleMin), r.difficolta].filter(Boolean).join(" · ")}
                </span>
              </Link>
              <Cuore id={r.id} preferito={r.preferito} titolo={r.titolo} />
            </li>
          ))}
        </ul>
      )}
      {foglio && (
        <Foglio titolo="Difficoltà e attrezzi" onChiudi={() => setFoglio(false)}>
          <ControlliDifficolta valore={filtri.difficoltaMax} onCambia={(difficoltaMax) => cambia({ difficoltaMax })} />
          <ControlliAttrezzi valore={filtri.senzaAttrezzi} onCambia={(senzaAttrezzi) => cambia({ senzaAttrezzi })} />
          <p className="text-[13px] text-muted-foreground">Le ricette senza difficoltà indicata compaiono solo con «Qualsiasi».</p>
          <button type="button" onClick={() => setFoglio(false)} className="min-h-13 rounded-full bg-primary font-semibold text-primary-foreground">
            Mostra {visibili.length} {visibili.length === 1 ? "ricetta" : "ricette"}
          </button>
        </Foglio>
      )}
    </div>
  );
}
