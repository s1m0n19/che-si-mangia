"use client";

import { useId, useMemo, useState } from "react";
import { suggerisciIngredienti, type Suggerimento, type VoceIngrediente } from "@/domain/suggerimenti";
import { cn } from "@/lib/utils";

/**
 * Sceglie un ingrediente dell'elenco con l'autocompletamento [RF-20, D38]: varianti e sinonimi,
 * i più usati prima. Non crea ingredienti nuovi. Svuota il campo dopo ogni scelta.
 */
export function ScegliIngrediente({
  voci,
  onScegli,
  escludi,
  etichetta,
  segnaposto,
  className,
  campoClassName,
}: {
  voci: VoceIngrediente[];
  onScegli: (s: Suggerimento) => void;
  /** Varianti da non proporre (già scelte). */
  escludi?: Set<number>;
  etichetta: string;
  segnaposto: string;
  className?: string;
  campoClassName?: string;
}) {
  const id = useId();
  const [testo, setTesto] = useState("");
  const [attivo, setAttivo] = useState(0);
  const [aperto, setAperto] = useState(false);
  const suggeriti = useMemo(
    () => (testo.trim() ? suggerisciIngredienti(voci, testo, 12).filter((s) => !escludi?.has(s.id)).slice(0, 6) : []),
    [voci, testo, escludi],
  );
  const visibile = aperto && suggeriti.length > 0;

  function scegli(s: Suggerimento) {
    onScegli(s);
    setTesto("");
    setAttivo(0);
  }

  return (
    <div className={cn("relative", className)}>
      <label htmlFor={`${id}-campo`} className="sr-only">
        {etichetta}
      </label>
      <input
        id={`${id}-campo`}
        role="combobox"
        aria-expanded={visibile}
        aria-controls={`${id}-elenco`}
        aria-activedescendant={visibile ? `${id}-${attivo}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        autoCapitalize="none"
        value={testo}
        placeholder={segnaposto}
        onChange={(e) => {
          setTesto(e.target.value);
          setAttivo(0);
          setAperto(true);
        }}
        onFocus={() => setAperto(true)}
        onBlur={() => setAperto(false)}
        onKeyDown={(e) => {
          if (!visibile) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setAttivo((a) => (a + 1) % suggeriti.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setAttivo((a) => (a - 1 + suggeriti.length) % suggeriti.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            scegli(suggeriti[attivo]);
          } else if (e.key === "Escape") setAperto(false);
        }}
        className={cn(
          "min-h-12 w-full rounded-xl border-[1.5px] border-input bg-card px-3 text-base placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:outline-none",
          campoClassName,
        )}
      />
      {visibile && (
        <ul id={`${id}-elenco`} role="listbox" aria-label="Suggerimenti" className="absolute inset-x-0 top-full z-30 mt-1 flex flex-col rounded-xl border border-input bg-popover p-1.5 shadow-lg">
          {suggeriti.map((s, i) => (
            <li
              key={s.id}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === attivo}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => scegli(s)}
              onMouseEnter={() => setAttivo(i)}
              className={cn("flex min-h-11 cursor-pointer flex-col justify-center rounded-lg px-2.5 py-1.5", i === attivo && "bg-secondary")}
            >
              <span className="text-base font-semibold">{s.nome}</span>
              <span className="text-[13px] text-muted-foreground">
                {s.sinonimo ? `«${s.sinonimo}» · ` : ""}
                {s.categoria}
                {s.usi > 0 ? ` · in ${s.usi} ${s.usi === 1 ? "ricetta" : "ricette"}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
