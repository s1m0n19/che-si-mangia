"use client";

import { ArrowLeftRight, Check, Heart } from "lucide-react";
import Link from "next/link";
import { formattaMinuti, NOMI_PORTATE } from "@/domain/formato";
import { NOMI_RESTRIZIONI, type Esito, type Restrizione, type Risultato } from "@/domain/ricerca";
import { AVVISO_ETICHETTE as AVVISO_SICUREZZA } from "@/components/ricette/corpo-ricetta";
import { InLista } from "@/components/spesa/in-lista";
import { cn } from "@/lib/utils";

/** Pagina ricetta aperta dalla ricerca: con le persone e le restrizioni scelte. */
export function hrefDaRicerca(id: number, persone: number | null, restrizioni: Restrizione[]): string {
  const parametri = new URLSearchParams({ da: "cerca" });
  if (persone !== null) parametri.set("persone", String(persone));
  if (restrizioni.length) parametri.set("senza", restrizioni.join(","));
  return `/ricette/${id}?${parametri}`;
}

function Voce({ r, persone, restrizioni, ultima }: { r: Risultato; persone: number | null; restrizioni: Restrizione[]; ultima: boolean }) {
  const { ricetta } = r;
  const href = hrefDaRicerca(ricetta.id, persone, restrizioni);
  const omettiTesto = restrizioni.length ? `${restrizioni.map((x) => NOMI_RESTRIZIONI[x]).join(" e ")} se ometti: ` : "ometti: ";
  return (
    <li className={cn("flex items-center gap-2", !ultima && "border-b border-dashed border-input")}>
      <Link href={href} className="flex flex-1 items-center gap-3 py-2.5 hover:text-primary">
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="font-heading text-lg leading-snug">{ricetta.titolo}</span>
          <span className="text-sm text-muted-foreground">{[NOMI_PORTATE[ricetta.portata], formattaMinuti(ricetta.tempoTotaleMin)].filter(Boolean).join(" · ")}</span>
          {r.mancanti.length > 0 && (
            <span className="text-sm text-destructive">manca: {r.mancanti.map((m) => (m.stasera ? `${m.nome} (stasera)` : m.nome)).join(", ")}</span>
          )}
          {r.variantiDiverse.map((v) => (
            <span key={v.chiesto} className="flex items-center gap-1.5 text-sm text-foreground/80">
              <ArrowLeftRight aria-hidden className="size-3.5 shrink-0" />
              {v.disponibile} al posto di {v.chiesto}
            </span>
          ))}
          {r.ometti.length > 0 && (
            <span className="text-sm text-foreground/80">
              {omettiTesto}
              {r.ometti.join(", ")}
            </span>
          )}
        </span>
        {ricetta.preferito && <Heart aria-label="Preferita" role="img" className="size-4.5 shrink-0 text-primary" fill="currentColor" />}
      </Link>
      {r.mancanti.length > 0 && <InLista id={ricetta.id} persone={persone} varianti={r.mancanti.map((m) => m.variantId)} nomi={r.mancanti.map((m) => m.nome)} />}
    </li>
  );
}

/** Risultati raggruppati [RF-22, §11.3], con l'avviso di sicurezza se c'è una restrizione [RNF-15]. */
export function Risultati({ esito, persone, restrizioni }: { esito: Esito; persone: number | null; restrizioni: Restrizione[] }) {
  const nessuno = esito.fattibili.length === 0 && esito.mancaQualcosa.length === 0;
  return (
    <div className="flex flex-col gap-5" aria-live="polite">
      {nessuno ? (
        <p className="rounded-xl border bg-card p-4 text-[15px]">Nessuna ricetta con questi ingredienti e filtri. Prova ad aggiungere qualcosa o a togliere un filtro.</p>
      ) : (
        <>
          {esito.fattibili.length > 0 && (
            <section aria-labelledby="ris-fattibili" className="flex flex-col">
              <h2 id="ris-fattibili" className="mb-1 flex items-center gap-2 text-[19px] font-medium">
                <Check aria-hidden className="size-4.5 text-[color-mix(in_oklch,var(--primary),green_55%)]" strokeWidth={2.6} />
                Fattibili subito <span className="font-sans text-sm text-muted-foreground">({esito.fattibili.length})</span>
              </h2>
              <ul>
                {esito.fattibili.map((r, i) => (
                  <Voce key={r.ricetta.id} r={r} persone={persone} restrizioni={restrizioni} ultima={i === esito.fattibili.length - 1} />
                ))}
              </ul>
            </section>
          )}
          {esito.mancaQualcosa.length > 0 && (
            <section aria-labelledby="ris-manca" className="flex flex-col">
              <h2 id="ris-manca" className="mb-1 text-[19px] font-medium">
                Manca qualcosa <span className="font-sans text-sm text-muted-foreground">({esito.mancaQualcosa.length})</span>
              </h2>
              <ul>
                {esito.mancaQualcosa.map((r, i) => (
                  <Voce key={r.ricetta.id} r={r} persone={persone} restrizioni={restrizioni} ultima={i === esito.mancaQualcosa.length - 1} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      {restrizioni.length > 0 && <p className="rounded-lg bg-secondary px-3 py-2.5 text-[13px] leading-snug text-muted-foreground">{AVVISO_SICUREZZA}</p>}
    </div>
  );
}
