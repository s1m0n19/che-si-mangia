"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Revisione } from "@/components/revisione/revisione";
import type { ElencoPerRevisione } from "@/domain/suggerimenti";
import { chiaveVariante, type VariantePronta } from "./chiedi-variante";
import { completaRicetta } from "@/domain/ricetta";

const nessunAbbonamento = () => () => {};

function leggi(id: number): VariantePronta | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(chiaveVariante(id)) ?? "null") as VariantePronta | null;
    return v && { ...v, ricetta: completaRicetta(v.ricetta) };
  } catch {
    return null;
  }
}

/**
 * Revisione di una variante [RF-14, RF-34, CA-11]: in modalità modifica, con la sintesi delle modifiche;
 * "Salva come nuova" la lega all'originale, che resta invariato. Monta solo nel browser.
 */
export function RevisioneVariante(p: { id: number; elenco: ElencoPerRevisione; tagUsati: { nome: string; ricette: number }[] }) {
  const nelBrowser = useSyncExternalStore(nessunAbbonamento, () => true, () => false);
  if (!nelBrowser) return <div className="min-h-dvh animate-pulse bg-muted/40" aria-busy="true" />;
  return <Contenuto {...p} />;
}

function Contenuto({ id, elenco, tagUsati }: { id: number; elenco: ElencoPerRevisione; tagUsati: { nome: string; ricette: number }[] }) {
  const [variante] = useState(() => leggi(id));
  if (!variante)
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4 px-5 py-16 text-center">
        <h1 className="text-2xl font-semibold">Nessuna variante da rivedere</h1>
        <p className="text-muted-foreground">Chiedila dalla pagina della ricetta: si apre qui appena è pronta.</p>
        <Link href={`/ricette/${id}`} className="font-semibold text-primary">
          Torna alla ricetta
        </Link>
      </div>
    );
  return (
    <Revisione
      iniziale={variante.ricetta}
      modo={{ tipo: "modifica", id }}
      variante
      elenco={elenco}
      tagUsati={tagUsati}
      indietro={`/ricette/${id}`}
      proposte={variante.proposte}
      avviso={`Variante preparata dall'IA («${variante.richiesta}»): ${variante.modifiche}`}
    />
  );
}
