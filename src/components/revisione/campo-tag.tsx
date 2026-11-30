"use client";

import { X } from "lucide-react";
import { useId, useState } from "react";
import { normalizzaTag } from "@/domain/archivio";
import { normalizzaNome } from "@/domain/testo";
import { cn } from "@/lib/utils";
import { campo } from "./stili";

/** Tag liberi con suggerimenti tra quelli già usati, i più frequenti prima [D45]. */
export function CampoTag({
  tag,
  onCambia,
  usati,
}: {
  tag: string[];
  onCambia: (tag: string[]) => void;
  usati: { nome: string; ricette: number }[];
}) {
  const id = useId();
  const [testo, setTesto] = useState("");
  const [attivo, setAttivo] = useState(-1);

  const presenti = new Set(tag.map(normalizzaNome));
  const disponibili = usati.filter((u) => !presenti.has(normalizzaNome(u.nome)));
  const q = normalizzaNome(testo);
  const suggeriti = q ? disponibili.filter((u) => normalizzaNome(u.nome).includes(q)).slice(0, 5) : [];
  const nuovo = q !== "" && !suggeriti.some((s) => normalizzaNome(s.nome) === q) && !presenti.has(q);
  const totale = suggeriti.length + (nuovo ? 1 : 0);

  function aggiungi(t: string) {
    const n = normalizzaTag(t);
    if (n && !presenti.has(normalizzaNome(n))) onCambia([...tag, n]);
    setTesto("");
    setAttivo(-1);
  }

  return (
    <div className="flex flex-col gap-2.5">
      {tag.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Tag della ricetta">
          {tag.map((t) => (
            <li key={t} className="flex items-center gap-0.5 rounded-full bg-secondary pl-3 text-[15px]">
              {t}
              <button
                type="button"
                aria-label={`Togli ${t}`}
                onClick={() => onCambia(tag.filter((x) => x !== t))}
                className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
              >
                <X aria-hidden className="size-3.5" strokeWidth={2.4} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <label htmlFor={`${id}-input`} className="sr-only">
          Aggiungi un tag
        </label>
        <input
          id={`${id}-input`}
          role="combobox"
          aria-expanded={totale > 0}
          aria-controls={`${id}-elenco`}
          aria-activedescendant={attivo >= 0 ? `${id}-${attivo}` : undefined}
          autoComplete="off"
          value={testo}
          placeholder="Aggiungi un tag…"
          onChange={(e) => {
            const v = e.target.value;
            if (v.endsWith(",")) aggiungi(v.slice(0, -1));
            else {
              setTesto(v);
              setAttivo(-1);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && totale) {
              e.preventDefault();
              setAttivo((a) => (a + 1) % totale);
            } else if (e.key === "ArrowUp" && totale) {
              e.preventDefault();
              setAttivo((a) => (a <= 0 ? totale - 1 : a - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (attivo >= 0 && attivo < suggeriti.length) aggiungi(suggeriti[attivo].nome);
              else if (testo.trim()) aggiungi(testo);
            } else if (e.key === "Escape") setTesto("");
          }}
          className={campo}
        />
        {totale > 0 && (
          <ul
            id={`${id}-elenco`}
            role="listbox"
            aria-label="Tag già usati"
            className="absolute inset-x-0 top-full z-30 mt-1 flex flex-col rounded-xl border border-input bg-popover p-1.5 shadow-lg"
          >
            {suggeriti.map((s, i) => (
              <li
                key={s.nome}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === attivo}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => aggiungi(s.nome)}
                className={cn("flex min-h-11 cursor-pointer items-center rounded-lg px-2.5 text-base", i === attivo && "bg-secondary")}
              >
                {s.nome}
                <span className="ml-auto text-[13px] text-muted-foreground">
                  {s.ricette} {s.ricette === 1 ? "ricetta" : "ricette"}
                </span>
              </li>
            ))}
            {nuovo && (
              <li
                id={`${id}-${suggeriti.length}`}
                role="option"
                aria-selected={attivo === suggeriti.length}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => aggiungi(testo)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center rounded-lg px-2.5 font-semibold text-primary",
                  suggeriti.length > 0 && "mt-1 border-t border-dashed border-input",
                  attivo === suggeriti.length && "bg-secondary",
                )}
              >
                Nuovo tag «{normalizzaTag(testo)}»
              </li>
            )}
          </ul>
        )}
      </div>
      {!q && disponibili.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Già usati:</span>
          {disponibili.slice(0, 6).map((u) => (
            <button
              key={u.nome}
              type="button"
              onClick={() => aggiungi(u.nome)}
              className="min-h-9 rounded-full border-[1.5px] border-dashed border-input px-3 text-sm hover:border-primary"
            >
              + {u.nome}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
