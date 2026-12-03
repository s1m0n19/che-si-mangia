import { Heart } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { richiediSessione } from "@/auth/sessione";
import { aperteDiRecente, inCorsoOggi } from "@/data/cucina";
import { formattaMinuti, formattaPersone, NOMI_PORTATE } from "@/domain/formato";

/** "In corso oggi" e "Aperte di recente" della home [RF-50, D43]. */
export async function SezioniHome() {
  await connection();
  await richiediSessione();
  const [inCorso, recenti] = await Promise.all([inCorsoOggi(), aperteDiRecente()]);

  return (
    <>
      {inCorso.length > 0 && (
        <section aria-labelledby="home-in-corso" className="flex flex-col gap-2.5">
          <h2 id="home-in-corso" className="text-xl font-medium">
            In corso oggi
          </h2>
          {inCorso.map((r) => (
            <div key={r.id} className="flex items-center gap-3.5 rounded-2xl border bg-card p-4">
              <div className="flex flex-1 flex-col gap-1">
                <Link href={`/ricette/${r.id}`} className="font-heading text-[19px] leading-snug font-semibold hover:text-primary">
                  {r.titolo}
                </Link>
                <span className="text-sm text-muted-foreground">
                  {formattaPersone(r.persone)} ·{" "}
                  {r.avanzamento.finita ? "tutti i passaggi fatti" : `passaggio ${r.avanzamento.corrente} di ${r.avanzamento.totale}`}
                </span>
                <div
                  role="progressbar"
                  aria-label={`Avanzamento di ${r.titolo}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(r.avanzamento.quota * 100)}
                  className="mt-1.5 h-1.5 rounded-full bg-muted"
                >
                  <div className="h-1.5 rounded-full bg-primary" style={{ width: `${r.avanzamento.quota * 100}%` }} />
                </div>
              </div>
              <Link
                href={`/ricette/${r.id}/cucina`}
                className="flex min-h-11 shrink-0 items-center rounded-full border-[1.5px] border-primary px-4 text-[15px] font-semibold text-primary hover:bg-primary/10"
              >
                Riprendi
              </Link>
            </div>
          ))}
        </section>
      )}

      {recenti.length > 0 && (
        <section aria-labelledby="home-recenti" className="flex flex-col">
          <h2 id="home-recenti" className="mb-1.5 text-xl font-medium">
            Aperte di recente
          </h2>
          <ul>
            {recenti.map((r, i) => (
              <li key={r.id} className={i < recenti.length - 1 ? "border-b border-dashed border-input" : ""}>
                <Link href={`/ricette/${r.id}`} className="flex items-center gap-3 py-3 hover:text-primary">
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="font-heading text-lg leading-snug">{r.titolo}</span>
                    <span className="text-sm text-muted-foreground">{[NOMI_PORTATE[r.portata], formattaMinuti(r.tempoTotaleMin)].filter(Boolean).join(" · ")}</span>
                  </span>
                  {r.preferito && <Heart role="img" aria-label="Preferita" className="size-5 shrink-0 text-primary" fill="currentColor" />}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
