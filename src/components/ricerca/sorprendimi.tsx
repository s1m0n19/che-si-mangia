"use client";

import { Shuffle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formattaMinuti, NOMI_PORTATE } from "@/domain/formato";
import type { Esito, Restrizione, Risultato } from "@/domain/ricerca";
import { candidatiSorpresa, daQuantoNonLaApri, pescaSorpresa } from "@/domain/sorprendimi";
import { hrefDaRicerca } from "./risultati";

type Stato = { tipo: "chiuso" } | { tipo: "nessuna" } | { tipo: "proposta"; scelta: Risultato; giro: number[]; adesso: number };

/** "Sorprendimi" (fase 8): una ricetta fattibile che non apri da almeno una settimana; "Un'altra" pesca di nuovo. */
export function Sorprendimi({ esito, persone, restrizioni }: { esito: Esito; persone: number | null; restrizioni: Restrizione[] }) {
  const [stato, setStato] = useState<Stato>({ tipo: "chiuso" });

  function pesca(giro: number[]) {
    const adesso = Date.now();
    const p = pescaSorpresa(candidatiSorpresa(esito, adesso), giro);
    setStato(p ? { tipo: "proposta", scelta: p.scelta, giro: p.giro, adesso } : { tipo: "nessuna" });
  }

  if (stato.tipo === "chiuso")
    return (
      <button type="button" onClick={() => pesca([])} className="flex min-h-11 items-center gap-2 self-start rounded-full border-[1.5px] border-primary px-4 font-semibold text-primary hover:bg-primary/10">
        <Shuffle aria-hidden className="size-4.5" />
        Sorprendimi
      </button>
    );

  if (stato.tipo === "nessuna")
    return (
      <p role="status" className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-[15px]">
        <span className="flex-1">Nessuna sorpresa: le ricette fattibili le hai aperte tutte negli ultimi 7 giorni. Aggiungi qualche ingrediente o togli un filtro.</span>
        <button type="button" onClick={() => setStato({ tipo: "chiuso" })} className="min-h-11 px-2 font-semibold text-primary">
          Ok
        </button>
      </p>
    );

  const { scelta, giro, adesso } = stato;
  const r = scelta.ricetta;
  const dati = [
    NOMI_PORTATE[r.portata],
    formattaMinuti(r.tempoTotaleMin),
    scelta.mancanti.length ? `manca: ${scelta.mancanti.map((m) => m.nome).join(", ")}` : "fattibile subito",
    daQuantoNonLaApri(r.apertaIl, adesso),
  ].filter(Boolean);
  return (
    <section aria-label="Sorprendimi" aria-live="polite" className="flex flex-col gap-2.5 rounded-2xl border-[1.5px] border-primary bg-card px-4 py-3.5">
      <p className="text-[13px] font-semibold tracking-[0.12em] text-primary uppercase">Sorprendimi</p>
      <Link href={hrefDaRicerca(r.id, persone, restrizioni)} className="flex flex-col gap-0.5 hover:text-primary">
        <span className="font-heading text-[22px] leading-tight font-semibold">{r.titolo}</span>
        <span className="text-sm text-muted-foreground">{dati.join(" · ")}</span>
      </Link>
      <div className="flex gap-2.5">
        <button type="button" onClick={() => pesca(giro)} className="min-h-11.5 flex-1 rounded-full border-[1.5px] border-input font-semibold hover:bg-secondary">
          Un&apos;altra
        </button>
        <Link
          href={hrefDaRicerca(r.id, persone, restrizioni)}
          className="flex min-h-11.5 flex-[1.4] items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground hover:opacity-95"
        >
          Apri la ricetta
        </Link>
      </div>
    </section>
  );
}
