"use client";

import { ArrowDown, ArrowRight, ArrowUp, ChevronDown, ChevronUp, CircleAlert, GripVertical, MoreHorizontal, Trash2, X } from "lucide-react";
import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { GruppoModulo, RigaModulo } from "@/domain/revisione";
import { UNITA, type Unita } from "@/domain/ricetta";
import type { VoceIngrediente } from "@/domain/suggerimenti";
import { cn } from "@/lib/utils";
import { CampoIngrediente } from "./campo-ingrediente";
import { campo, casella, pulsanteIcona } from "./stili";

const A_PAROLE = "a parole";

export interface ManigliaProps {
  onPointerDown: (e: PointerEvent<HTMLElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
  onPointerCancel: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
  style: CSSProperties;
}

/**
 * Quantità e unità. L'ultima voce dell'elenco delle unità passa alla quantità a parole
 * ("q.b.", "una manciata"); scegliendo di nuovo un'unità si torna alla quantità numerica.
 */
function Quantita({ riga, onCambia, compatta }: { riga: RigaModulo; onCambia: (p: Partial<RigaModulo>) => void; compatta?: boolean }) {
  return (
    <>
      {riga.aParole ? (
        <input
          aria-label="Quantità a parole"
          value={riga.quantitaTesto}
          placeholder="q.b."
          onChange={(e) => onCambia({ quantitaTesto: e.target.value })}
          className={cn(campo, "italic", compatta ? "" : "flex-1")}
        />
      ) : (
        <input
          aria-label="Quantità"
          inputMode="decimal"
          value={riga.quantita}
          onChange={(e) => onCambia({ quantita: e.target.value })}
          className={cn(campo, compatta ? "" : "w-20 shrink-0")}
        />
      )}
      <select
        aria-label="Unità"
        value={riga.aParole ? A_PAROLE : riga.unita}
        onChange={(e) =>
          e.target.value === A_PAROLE
            ? onCambia({ aParole: true, quantitaTesto: riga.quantitaTesto || "q.b." })
            : onCambia({ aParole: false, unita: e.target.value as Unita })
        }
        className={cn(campo, "px-2", compatta ? "" : riga.aParole ? "w-32 shrink-0" : "flex-1")}
      >
        {UNITA.map((u) => (
          <option key={u} value={u}>
            {u}
          </option>
        ))}
        <option value={A_PAROLE}>a parole…</option>
      </select>
    </>
  );
}

function ValoreOriginale({ valore, onTogli }: { valore: string; onTogli: () => void }) {
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <ArrowRight aria-hidden className="size-4 shrink-0" />
      <span className="flex-1">Convertito da «{valore}»</span>
      <button type="button" aria-label="Togli il valore originale" onClick={onTogli} className={cn(pulsanteIcona, "size-9")}>
        <X aria-hidden className="size-4" />
      </button>
    </p>
  );
}

function AvvisoNuovo({ onClassifica }: { onClassifica: () => void }) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-primary/10 px-3 py-1.5 text-[15px] text-foreground">
      <CircleAlert aria-hidden className="size-5 shrink-0 text-primary" />
      <span className="flex-1 leading-snug">
        <strong>Non è nell&apos;elenco.</strong> Indica famiglia e proprietà prima di salvare.
      </span>
      <button type="button" onClick={onClassifica} className="min-h-11 shrink-0 px-2 font-semibold text-primary">
        Classifica
      </button>
    </div>
  );
}

export function RigaIngrediente({
  riga,
  indice,
  totale,
  gruppi,
  gruppoChiave,
  voci,
  nonRiconosciuto,
  aperta,
  trascinata,
  maniglia,
  onApri,
  onCambia,
  onNuovo,
  onElimina,
  onSposta,
  onSpostaInGruppo,
}: {
  riga: RigaModulo;
  indice: number;
  totale: number;
  /** Gruppi con nome, per spostare la riga; vuoto se la ricetta non è divisa in gruppi. */
  gruppi: GruppoModulo[];
  gruppoChiave: string;
  voci: VoceIngrediente[];
  nonRiconosciuto: boolean;
  aperta: boolean;
  trascinata: boolean;
  maniglia: ManigliaProps;
  onApri: (aperta: boolean) => void;
  onCambia: (p: Partial<RigaModulo>) => void;
  onNuovo: (nome: string) => void;
  onElimina: () => void;
  onSposta: (a: number) => void;
  onSpostaInGruppo: (gruppo: string) => void;
}) {
  const [scrivendo, setScrivendo] = useState(false);
  const daClassificare = nonRiconosciuto && !scrivendo;
  const nome = riga.ingrediente.trim() || "riga senza nome";
  const evidenziata = aperta || trascinata;

  const dettagli = (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-2 border-t border-dashed border-input pt-2">
      {gruppi.length > 1 && (
        <label className="mr-2 flex items-center gap-2 text-[15px]">
          Gruppo
          <select value={gruppoChiave} onChange={(e) => onSpostaInGruppo(e.target.value)} className={cn(campo, "w-auto px-2")}>
            {gruppi.map((g) => (
              <option key={g.chiave} value={g.chiave}>
                {g.nome.trim() || "senza nome"}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        type="button"
        disabled={indice === 0}
        onClick={() => onSposta(indice - 1)}
        className="flex min-h-11 items-center gap-1 px-2.5 text-[15px] text-muted-foreground disabled:opacity-40 md:hidden"
      >
        <ArrowUp aria-hidden className="size-4.5" />
        Su
      </button>
      <button
        type="button"
        disabled={indice === totale - 1}
        onClick={() => onSposta(indice + 1)}
        className="flex min-h-11 items-center gap-1 px-2.5 text-[15px] text-muted-foreground disabled:opacity-40 md:hidden"
      >
        <ArrowDown aria-hidden className="size-4.5" />
        Giù
      </button>
      <span className="flex-1" />
      <button type="button" onClick={onElimina} className="flex min-h-11 items-center gap-1 px-2.5 text-[15px] text-primary">
        <Trash2 aria-hidden className="size-4.5" />
        Elimina
      </button>
    </div>
  );

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border bg-card p-3 md:p-1.5",
        riga.facoltativo && "border-dashed border-input",
        evidenziata && "border-2 border-primary",
        trascinata && "shadow-lg",
      )}
    >
      {/* Telefono: nome sopra, quantità sotto, dettagli a scomparsa */}
      <div className="flex flex-col gap-2 md:hidden">
        <div className="flex items-center gap-2">
          <CampoIngrediente
            valore={riga.ingrediente}
            onCambia={(v) => onCambia({ ingrediente: v })}
            onNuovo={onNuovo}
            voci={voci}
            nonRiconosciuto={daClassificare}
            onAttivo={setScrivendo}
            className="flex-1"
          />
          {riga.facoltativo && !aperta && (
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[13px] font-semibold text-muted-foreground">facoltativo</span>
          )}
          <button
            type="button"
            aria-expanded={aperta}
            aria-label={aperta ? `Chiudi i dettagli di ${nome}` : `Dettagli di ${nome}`}
            onClick={() => onApri(!aperta)}
            className={cn(pulsanteIcona, aperta && "text-primary")}
          >
            {aperta ? <ChevronUp aria-hidden className="size-5" /> : <ChevronDown aria-hidden className="size-5" />}
          </button>
        </div>
        <div className="flex gap-2">
          <Quantita riga={riga} onCambia={onCambia} />
        </div>
        {aperta && (
          <>
            <label className="flex flex-col gap-1">
              <span className="text-[13px] font-semibold text-muted-foreground">Nota di preparazione</span>
              <input value={riga.nota} placeholder="es. tritata finemente" onChange={(e) => onCambia({ nota: e.target.value })} className={campo} />
            </label>
            <label className="flex min-h-11 items-center gap-2 text-[15px]">
              <input type="checkbox" checked={riga.facoltativo} onChange={(e) => onCambia({ facoltativo: e.target.checked })} className={casella} />
              Facoltativo
            </label>
            {dettagli}
          </>
        )}
        {!aperta && riga.nota.trim() && <p className="text-sm text-muted-foreground">{riga.nota}</p>}
      </div>

      {/* Tablet e computer: una riga a colonne, dettagli dal pulsante "altro" */}
      <div className="hidden grid-cols-[28px_80px_112px_minmax(0,1.3fr)_minmax(0,1fr)_56px_44px] items-center gap-2 md:grid">
        <button type="button" aria-label={`Sposta ${nome}`} {...maniglia} className="flex h-11 w-7 items-center justify-center text-muted-foreground">
          <GripVertical aria-hidden className="size-4.5" />
        </button>
        {riga.aParole ? (
          <div className="col-span-2 grid grid-cols-[minmax(0,1fr)_112px] gap-2">
            <Quantita riga={riga} onCambia={onCambia} compatta />
          </div>
        ) : (
          <Quantita riga={riga} onCambia={onCambia} compatta />
        )}
        <CampoIngrediente valore={riga.ingrediente} onCambia={(v) => onCambia({ ingrediente: v })} onNuovo={onNuovo} voci={voci} nonRiconosciuto={daClassificare} onAttivo={setScrivendo} />
        <input aria-label={`Nota per ${nome}`} value={riga.nota} placeholder="nota" onChange={(e) => onCambia({ nota: e.target.value })} className={cn(campo, "text-[15px]")} />
        <label className="flex min-h-11 items-center justify-center">
          <span className="sr-only">Facoltativo</span>
          <input type="checkbox" checked={riga.facoltativo} onChange={(e) => onCambia({ facoltativo: e.target.checked })} className={casella} />
        </label>
        <button
          type="button"
          aria-expanded={aperta}
          aria-label={`Altro per ${nome}`}
          onClick={() => onApri(!aperta)}
          className={cn(pulsanteIcona, aperta && "text-primary")}
        >
          <MoreHorizontal aria-hidden className="size-5" />
        </button>
      </div>
      {aperta && <div className="hidden md:block md:px-1.5">{dettagli}</div>}

      {riga.valoreOriginale && (
        <div className="md:pl-9">
          <ValoreOriginale valore={riga.valoreOriginale} onTogli={() => onCambia({ valoreOriginale: null })} />
        </div>
      )}
      {daClassificare && (
        <div className="md:pl-9">
          <AvvisoNuovo onClassifica={() => onNuovo(riga.ingrediente.trim())} />
        </div>
      )}
    </div>
  );
}
