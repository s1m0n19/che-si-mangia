"use client";

import { PROPRIETA, type Proprieta } from "@/domain/ingredienti";
import type { Proprieta4, ProprietaVariante } from "@/domain/gestione-ingredienti";
import { cn } from "@/lib/utils";

export const ETICHETTE: Record<Proprieta, string> = {
  glutine: "Contiene glutine",
  lattosio: "Contiene lattosio",
  carnePesce: "È carne o pesce",
  origineAnimale: "Di origine animale",
};

export const BREVI: Record<Proprieta, string> = {
  glutine: "Glutine",
  lattosio: "Lattosio",
  carnePesce: "Carne o pesce",
  origineAnimale: "Origine animale",
};

/** Lattosio e carne/pesce implicano l'origine animale; senza origine animale cadono entrambi. */
export function conImplicazioni(p: Proprieta4, cambiata: Proprieta, valore: boolean): Proprieta4 {
  const n = { ...p, [cambiata]: valore };
  if ((cambiata === "lattosio" || cambiata === "carnePesce") && valore) n.origineAnimale = true;
  if (cambiata === "origineAnimale" && !valore) Object.assign(n, { lattosio: false, carnePesce: false });
  return n;
}

/** Proprietà della famiglia: quattro caselle. */
export function CaselleProprieta({ valori, onCambia }: { valori: Proprieta4; onCambia: (p: Proprieta4) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
      {PROPRIETA.map((p) => (
        <label key={p} className={cn("flex min-h-12 items-center gap-2.5 rounded-lg border-[1.5px] px-3 text-[15px]", valori[p] ? "border-primary" : "border-input")}>
          <input type="checkbox" checked={valori[p]} onChange={(e) => onCambia(conImplicazioni(valori, p, e.target.checked))} className="size-5 shrink-0 accent-primary" />
          {BREVI[p]}
        </label>
      ))}
    </div>
  );
}

/**
 * Proprietà della variante: per ciascuna "come la famiglia", sì, no [D34].
 * Le implicazioni si applicano ai valori effettivi; un valore uguale alla famiglia torna "come la famiglia".
 */
export function SceltaProprieta({
  famiglia,
  valori,
  onCambia,
}: {
  famiglia: Proprieta4;
  valori: ProprietaVariante;
  onCambia: (p: ProprietaVariante) => void;
}) {
  function scegli(p: Proprieta, v: boolean | null) {
    const effettive = {} as Proprieta4;
    for (const k of PROPRIETA) effettive[k] = valori[k] ?? famiglia[k];
    const dopo = conImplicazioni(effettive, p, v ?? famiglia[p]);
    const nuove = {} as ProprietaVariante;
    for (const k of PROPRIETA) nuove[k] = k === p ? v : dopo[k] === effettive[k] ? valori[k] : dopo[k] === famiglia[k] ? null : dopo[k];
    onCambia(nuove);
  }

  return (
    <div className="flex flex-col gap-3">
      {PROPRIETA.map((p) => {
        const opzioni: [boolean | null, string][] = [
          [null, `Come famiglia · ${famiglia[p] ? "sì" : "no"}`],
          [true, "Sì"],
          [false, "No"],
        ];
        return (
          <div key={p} className="flex flex-col gap-1.5">
            <span id={`prop-${p}`} className="text-base">
              {ETICHETTE[p]}
            </span>
            <div role="radiogroup" aria-labelledby={`prop-${p}`} className="grid grid-cols-[1.7fr_1fr_1fr] overflow-hidden rounded-lg border-[1.5px] border-input">
              {opzioni.map(([v, testo], i) => {
                const scelto = valori[p] === v;
                return (
                  <button
                    key={testo}
                    type="button"
                    role="radio"
                    aria-checked={scelto}
                    onClick={() => scegli(p, v)}
                    className={cn("min-h-11 px-2 text-sm", i > 0 && "border-l border-input", scelto ? "bg-primary font-semibold text-primary-foreground" : "bg-card hover:bg-secondary")}
                  >
                    {testo}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
