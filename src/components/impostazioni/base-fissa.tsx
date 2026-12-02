"use client";

import { X } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { aggiungiABaseFissaAzione, togliDaBaseFissaAzione } from "@/app/(app)/impostazioni/base-fissa/azioni";
import { ScegliIngrediente } from "@/components/ingredienti/scegli-ingrediente";
import type { VoceIngrediente } from "@/domain/suggerimenti";

export interface ElementoBase {
  id: number;
  nome: string;
  /** Variante generica: vale qualsiasi tipo della famiglia; `esempi` ne elenca alcuni. */
  generica: boolean;
  esempi: string[];
}

type Azione = { tipo: "aggiungi"; elemento: ElementoBase } | { tipo: "togli"; id: number };

/** Base fissa in Impostazioni [RF-60, D37, D92]: aggiungi con l'autocompletamento, togli con la ×. */
export function BaseFissa({ elementi, voci, esempiDi }: { elementi: ElementoBase[]; voci: VoceIngrediente[]; esempiDi: Record<number, ElementoBase> }) {
  const [lista, applica] = useOptimistic(elementi, (l, a: Azione) => (a.tipo === "aggiungi" ? [...l, a.elemento] : l.filter((x) => x.id !== a.id)));
  const [, avvia] = useTransition();
  const presenti = new Set(lista.map((x) => x.id));

  return (
    <div className="flex flex-col gap-4">
      <ScegliIngrediente
        voci={voci}
        escludi={presenti}
        etichetta="Aggiungi alla base fissa"
        segnaposto="Aggiungi un ingrediente…"
        onScegli={(s) =>
          avvia(async () => {
            applica({ tipo: "aggiungi", elemento: esempiDi[s.id] ?? { id: s.id, nome: s.nome, generica: false, esempi: [] } });
            await aggiungiABaseFissaAzione(s.id);
          })
        }
      />
      {lista.length === 0 ? (
        <p className="rounded-xl border bg-card p-4 text-[15px]">La base fissa è vuota: aggiungi ciò che in casa non manca mai.</p>
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-xl border bg-card">
          {lista.map((x, i) => (
            <li key={x.id} className={`flex min-h-13 items-center gap-2 pr-1.5 pl-4 ${i < lista.length - 1 ? "border-b border-dashed border-input" : ""}`}>
              <span className="flex flex-1 flex-col py-1.5">
                <span className="text-base">{x.nome}</span>
                {x.generica && x.esempi.length > 0 && <span className="text-[13px] text-muted-foreground">qualsiasi tipo ({x.esempi.join(", ")}…)</span>}
              </span>
              <button
                type="button"
                aria-label={`Togli ${x.nome}`}
                onClick={() =>
                  avvia(async () => {
                    applica({ tipo: "togli", id: x.id });
                    await togliDaBaseFissaAzione(x.id);
                  })
                }
                className="flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X aria-hidden className="size-4" strokeWidth={2.2} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[13px] text-muted-foreground">Scegliendo il nome di una famiglia («sale», «pasta») vale qualsiasi suo tipo.</p>
    </div>
  );
}
