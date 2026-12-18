import { ChevronRight, CookingPot, Heart } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { richiediSessione } from "@/auth/sessione";
import { aperteDiRecente, inCorsoOggi, type InCorso, type Recente } from "@/data/cucina";
import { formattaMinuti, formattaPersone, NOMI_PORTATE } from "@/domain/formato";

/** "In corso oggi" e "Aperte di recente" della home [RF-50, D43]. */
export async function SezioniHome() {
  await connection();
  await richiediSessione();
  const [inCorso, recenti] = await Promise.all([inCorsoOggi(), aperteDiRecente()]);
  return <SezioniHomeVista inCorso={inCorso} recenti={recenti} />;
}

/** Presentazione delle due sezioni, separata dalla lettura dei dati. */
export function SezioniHomeVista({ inCorso, recenti }: { inCorso: InCorso[]; recenti: Recente[] }) {
  return (
    <>
      {inCorso.length > 0 && (
        <section aria-labelledby="home-in-corso" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="home-in-corso" className="text-[22px] font-medium">
              In corso oggi
            </h2>
            {inCorso.length > 1 && <span className="text-sm text-muted-foreground">{inCorso.length} ricette</span>}
          </div>
          <ul className="flex flex-col gap-3">
            {inCorso.map((r) => {
              const percentuale = Math.round(r.avanzamento.quota * 100);
              return (
                <li key={r.id} className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <Link
                        href={`/ricette/${r.id}`}
                        className="rounded font-heading text-[19px] leading-snug font-semibold hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        {r.titolo}
                      </Link>
                      <span className="text-sm text-muted-foreground">
                        {formattaPersone(r.persone)} · {r.avanzamento.finita ? "tutti i passaggi fatti" : `passaggio ${r.avanzamento.corrente} di ${r.avanzamento.totale}`}
                      </span>
                    </div>
                    <Link
                      href={`/ricette/${r.id}/cucina`}
                      aria-label={`Riprendi ${r.titolo}`}
                      className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-primary px-4 text-[15px] font-semibold text-primary hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <CookingPot aria-hidden className="size-4.5" strokeWidth={1.9} />
                      Riprendi
                    </Link>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      role="progressbar"
                      aria-label={`Avanzamento di ${r.titolo}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={percentuale}
                      className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
                    >
                      <div className="h-full rounded-full bg-primary" style={{ width: `${percentuale}%` }} />
                    </div>
                    <span aria-hidden className="w-10 text-right text-sm font-semibold text-foreground/80 tabular-nums">
                      {percentuale}%
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {recenti.length > 0 && (
        <section aria-labelledby="home-recenti" className="flex flex-col gap-3">
          <h2 id="home-recenti" className="text-[22px] font-medium">
            Aperte di recente
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border bg-card">
            {recenti.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/ricette/${r.id}`}
                  className="group flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-secondary/50 focus-visible:bg-secondary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-heading text-[17px] leading-snug group-hover:text-primary">{r.titolo}</span>
                    <span className="text-[13px] text-muted-foreground">{[NOMI_PORTATE[r.portata], formattaMinuti(r.tempoTotaleMin)].filter(Boolean).join(" · ")}</span>
                  </span>
                  {r.preferito && <Heart role="img" aria-label="Preferita" className="size-4.5 shrink-0 text-primary" fill="currentColor" />}
                  <ChevronRight aria-hidden className="size-4.5 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
