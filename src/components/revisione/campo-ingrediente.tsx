"use client";

import { Plus } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { suggerisciIngredienti, type VoceIngrediente } from "@/domain/suggerimenti";
import { cn } from "@/lib/utils";
import { campo } from "./stili";

/**
 * Nome dell'ingrediente con autocompletamento [D38, D69]: varianti e sinonimi, i più usati prima;
 * in fondo, se il testo non coincide con nulla, "Nuovo ingrediente «…»".
 */
export function CampoIngrediente({
  valore,
  onCambia,
  onNuovo,
  voci,
  nonRiconosciuto,
  onAttivo,
  className,
}: {
  valore: string;
  onCambia: (v: string) => void;
  onNuovo: (nome: string) => void;
  voci: VoceIngrediente[];
  nonRiconosciuto: boolean;
  /** Avvisa quando il campo prende o perde il fuoco. */
  onAttivo?: (attivo: boolean) => void;
  className?: string;
}) {
  const id = useId();
  const [aperto, setAperto] = useState(false);
  const [attivo, setAttivo] = useState(0);

  const suggerimenti = useMemo(() => (aperto ? suggerisciIngredienti(voci, valore, 6) : []), [aperto, voci, valore]);
  const nuovo = valore.trim() !== "" && !suggerimenti.some((s) => s.esatto);
  const totale = suggerimenti.length + (nuovo ? 1 : 0);
  const visibile = aperto && totale > 0;

  function scegli(i: number) {
    if (i < suggerimenti.length) onCambia(suggerimenti[i].nome);
    else onNuovo(valore.trim());
    setAperto(false);
  }

  return (
    <div className={cn("relative", className)}>
      <input
        role="combobox"
        aria-label="Ingrediente"
        aria-expanded={visibile}
        aria-controls={`${id}-elenco`}
        aria-activedescendant={visibile ? `${id}-${attivo}` : undefined}
        aria-autocomplete="list"
        aria-invalid={nonRiconosciuto || undefined}
        autoComplete="off"
        autoCapitalize="none"
        value={valore}
        placeholder="Ingrediente"
        onChange={(e) => {
          onCambia(e.target.value);
          setAperto(true);
          setAttivo(0);
        }}
        onFocus={() => {
          setAperto(true);
          onAttivo?.(true);
        }}
        onBlur={() => {
          setAperto(false);
          onAttivo?.(false);
        }}
        onKeyDown={(e) => {
          if (!visibile) {
            if (e.key === "ArrowDown") setAperto(true);
            return;
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setAttivo((a) => (a + 1) % totale);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setAttivo((a) => (a - 1 + totale) % totale);
          } else if (e.key === "Enter") {
            e.preventDefault();
            scegli(attivo);
          } else if (e.key === "Escape") {
            setAperto(false);
          }
        }}
        className={cn(campo, "font-semibold")}
      />
      {visibile && (
        <ul
          id={`${id}-elenco`}
          role="listbox"
          aria-label="Suggerimenti"
          className="absolute inset-x-0 top-full z-30 mt-1 flex flex-col rounded-xl border border-input bg-popover p-1.5 shadow-lg"
        >
          {suggerimenti.map((s, i) => (
            <li
              key={s.id}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === attivo}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => scegli(i)}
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
          {nuovo && (
            <li
              id={`${id}-${suggerimenti.length}`}
              role="option"
              aria-selected={attivo === suggerimenti.length}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => scegli(suggerimenti.length)}
              onMouseEnter={() => setAttivo(suggerimenti.length)}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2.5 font-semibold text-primary",
                suggerimenti.length > 0 && "mt-1 border-t border-dashed border-input",
                attivo === suggerimenti.length && "bg-secondary",
              )}
            >
              <Plus aria-hidden className="size-4.5" />
              Nuovo ingrediente «{valore.trim()}»
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
