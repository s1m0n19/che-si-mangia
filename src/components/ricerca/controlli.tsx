"use client";

import { X } from "lucide-react";
import { ScegliIngrediente } from "@/components/ingredienti/scegli-ingrediente";
import { NOMI_PORTATE } from "@/domain/formato";
import { NOMI_RESTRIZIONI, RESTRIZIONI, type IngredienteRicerca, type Restrizione } from "@/domain/ricerca";
import { NOMI_DIFFICOLTA_MASSIMA, type DifficoltaMassima } from "@/domain/filtri";
import { ATTREZZI, PORTATE, type Attrezzo, type Portata } from "@/domain/ricetta";
import type { VoceIngrediente } from "@/domain/suggerimenti";
import { cn } from "@/lib/utils";

export const TEMPI = [null, 15, 30, 45, 60, 90] as const;

export const chip = (attivo: boolean, piccolo = false) =>
  cn(
    "flex shrink-0 items-center gap-1.5 rounded-full border-[1.5px] px-3.5 whitespace-nowrap",
    piccolo ? "min-h-10 text-sm" : "min-h-11 text-[15px]",
    attivo ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input hover:border-primary",
  );

const titolo = "text-sm font-semibold text-muted-foreground";

export const etichettaTempo = (t: number | null) => (t === null ? "Qualsiasi" : t === 60 ? "≤ 1 ora" : t === 90 ? "≤ 1 ora e ½" : `≤ ${t} min`);

export function ControlliTempo({ valore, onCambia, piccolo }: { valore: number | null; onCambia: (t: number | null) => void; piccolo?: boolean }) {
  return (
    <fieldset className="flex flex-col">
      <legend className={cn(titolo, "mb-2")}>
        Tempo massimo <span className="font-normal">· preparazione + cottura</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {TEMPI.map((t) => (
          <button key={t ?? "qualsiasi"} type="button" aria-pressed={valore === t} onClick={() => onCambia(t)} className={chip(valore === t, piccolo)}>
            {etichettaTempo(t)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ControlliPortata({ valore, onCambia, piccolo }: { valore: Portata | null; onCambia: (p: Portata | null) => void; piccolo?: boolean }) {
  return (
    <fieldset className="flex flex-col">
      <legend className={cn(titolo, "mb-2")}>Portata</legend>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={valore === null} onClick={() => onCambia(null)} className={chip(valore === null, piccolo)}>
          Qualsiasi
        </button>
        {PORTATE.map((p) => (
          <button key={p} type="button" aria-pressed={valore === p} onClick={() => onCambia(p)} className={chip(valore === p, piccolo)}>
            {NOMI_PORTATE[p]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Persone: solo ricalcolo delle dosi, nessuna esclusione [RF-24, D18]. null = come scritto nella ricetta. */
export function ControlliPersone({ valore, onCambia }: { valore: number | null; onCambia: (n: number | null) => void }) {
  const n = valore ?? 0;
  return (
    <div className="flex items-center gap-3">
      <span className="flex flex-1 flex-col gap-0.5">
        <span id="ctrl-persone" className={titolo}>
          Persone
        </span>
        <span className="text-[13px] text-muted-foreground">{valore === null ? "Come scritto in ogni ricetta" : "Ricalcola le dosi, non esclude ricette"}</span>
      </span>
      <div role="group" aria-labelledby="ctrl-persone" className="flex items-center gap-1 rounded-full border-[1.5px] border-input p-1">
        <button
          type="button"
          aria-label="Meno persone"
          disabled={valore === null}
          onClick={() => onCambia(n <= 1 ? null : n - 1)}
          className="size-11 rounded-full bg-secondary text-[22px] disabled:opacity-40"
        >
          −
        </button>
        <output aria-live="polite" className="min-w-11 text-center text-lg font-semibold">
          {valore ?? "—"}
        </output>
        <button type="button" aria-label="Più persone" onClick={() => onCambia(valore === null ? 2 : n + 1)} className="size-11 rounded-full bg-primary text-[22px] text-primary-foreground">
          +
        </button>
      </div>
    </div>
  );
}

export function ControlliRestrizioni({ valore, onCambia, compatti }: { valore: Restrizione[]; onCambia: (r: Restrizione[]) => void; compatti?: boolean }) {
  const cambia = (r: Restrizione, si: boolean) => onCambia(si ? [...valore, r] : valore.filter((x) => x !== r));
  if (compatti)
    return (
      <div className="flex flex-wrap gap-2">
        {RESTRIZIONI.map((r) => (
          <button key={r} type="button" aria-pressed={valore.includes(r)} onClick={() => cambia(r, !valore.includes(r))} className={chip(valore.includes(r), true)}>
            {NOMI_RESTRIZIONI[r]}
          </button>
        ))}
      </div>
    );
  const spiegazione: Record<Restrizione, string | null> = { glutine: null, lattosio: null, vegetariano: "niente carne né pesce", vegano: "niente di origine animale" };
  return (
    <fieldset className="flex flex-col">
      <legend className={cn(titolo, "mb-1")}>Restrizioni</legend>
      {RESTRIZIONI.map((r, i) => (
        <label key={r} className={cn("flex min-h-12 items-center gap-3 text-base", i < RESTRIZIONI.length - 1 && "border-b border-dashed border-input")}>
          <span className="flex flex-1 flex-col">
            <span className="first-letter:uppercase">{NOMI_RESTRIZIONI[r]}</span>
            {spiegazione[r] && <span className="text-[13px] text-muted-foreground">{spiegazione[r]}</span>}
          </span>
          <input type="checkbox" checked={valore.includes(r)} onChange={(e) => cambia(r, e.target.checked)} className="size-5.5 accent-primary" />
        </label>
      ))}
    </fieldset>
  );
}

/** Esclusioni: la variante generica esclude tutta la famiglia [D64]. */
export function ControlliEsclusioni({
  valore,
  onCambia,
  voci,
  catalogo,
  conSpiegazione = true,
}: {
  valore: number[];
  onCambia: (v: number[]) => void;
  voci: VoceIngrediente[];
  catalogo: Map<number, IngredienteRicerca>;
  conSpiegazione?: boolean;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className={cn(titolo, "font-sans")}>Ingredienti da escludere</h3>
      {valore.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {valore.map((id) => {
            const i = catalogo.get(id);
            if (!i) return null;
            return (
              <li key={id} className="flex items-center gap-0.5 rounded-full bg-secondary pl-3 text-[15px]">
                {i.nome}
                {i.generica && <span className="ml-1 text-[13px] text-muted-foreground">· tutta la famiglia</span>}
                <button
                  type="button"
                  aria-label={`Non escludere più ${i.nome}`}
                  onClick={() => onCambia(valore.filter((x) => x !== id))}
                  className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                >
                  <X aria-hidden className="size-3.5" strokeWidth={2.4} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <ScegliIngrediente
        voci={voci}
        escludi={new Set(valore)}
        etichetta="Escludi un ingrediente"
        segnaposto="Escludi un ingrediente…"
        campoClassName="min-h-11 rounded-lg bg-background"
        onScegli={(s) => onCambia([...valore, s.id])}
      />
      {conSpiegazione && (
        <p className="text-[13px] leading-snug text-muted-foreground">
          Escludendo una famiglia («aglio») spariscono tutte le sue varianti; una variante («aglio in polvere») esclude solo sé stessa.
        </p>
      )}
    </section>
  );
}

/** Difficoltà massima (fase 9): le ricette senza difficoltà indicata passano solo con "Qualsiasi". */
export function ControlliDifficolta({ valore, onCambia, piccolo }: { valore: DifficoltaMassima; onCambia: (d: DifficoltaMassima) => void; piccolo?: boolean }) {
  return (
    <fieldset className="flex flex-col">
      <legend className={cn(titolo, "mb-2")}>Difficoltà</legend>
      <div className="flex flex-wrap gap-2">
        {([null, "facile", "media"] as const).map((d) => (
          <button key={d ?? "qualsiasi"} type="button" aria-pressed={valore === d} onClick={() => onCambia(d)} className={chip(valore === d, piccolo)}>
            {d === null ? "Qualsiasi" : NOMI_DIFFICOLTA_MASSIMA[d]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Attrezzi da evitare (fase 9): "senza forno", "senza planetaria"… */
export function ControlliAttrezzi({ valore, onCambia, piccolo }: { valore: Attrezzo[]; onCambia: (a: Attrezzo[]) => void; piccolo?: boolean }) {
  return (
    <fieldset className="flex flex-col">
      <legend className={cn(titolo, "mb-2")}>Senza attrezzi</legend>
      <div className="flex flex-wrap gap-2">
        {ATTREZZI.map((a) => {
          const escluso = valore.includes(a);
          return (
            <button key={a} type="button" aria-pressed={escluso} onClick={() => onCambia(escluso ? valore.filter((x) => x !== a) : [...valore, a])} className={chip(escluso, piccolo)}>
              {a}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Etichetta del filtro rapido: "Facili · senza forno"; null se non è impostato niente. */
export function etichettaDifficoltaAttrezzi(d: DifficoltaMassima, senza: Attrezzo[]): string | null {
  const parti = [d === "facile" ? "Facili" : d === "media" ? "Facili e medie" : null, senza.length ? `senza ${senza.join(", ")}` : null].filter(Boolean);
  return parti.length ? parti.join(" · ") : null;
}
