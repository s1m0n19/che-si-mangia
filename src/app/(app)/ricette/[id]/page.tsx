import { ChevronLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { Cuore } from "@/components/ricette/cuore";
import { EliminaRicetta } from "@/components/ricette/elimina-ricetta";
import { SegnaAperta } from "@/components/ricette/segna-aperta";
import { leggiRicetta } from "@/data/ricette";
import { formattaMinuti, formattaPersone, formattaQuantita, NOMI_PORTATE } from "@/domain/formato";
import { righePerPersone } from "@/domain/porzioni";
import type { RigaIngrediente } from "@/domain/ricetta";

/** Scheda in sola lettura [fase 1]; porzioni e modalità cucina arrivano con la fase 4. */
export default function SchedaPage({ params, searchParams }: PageProps<"/ricette/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/ricette" className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary">
        <ChevronLeft aria-hidden className="size-5" />
        Ricette
      </Link>
      <Suspense fallback={<Caricamento />}>
        <Scheda params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** Righe raggruppate in ordine, con il nome del gruppo (null = nessun gruppo) [D83]. */
function perGruppo<R extends RigaIngrediente>(righe: R[]) {
  const gruppi: { nome: string | null; righe: R[] }[] = [];
  for (const r of righe) {
    const ultimo = gruppi.at(-1);
    if (ultimo && ultimo.nome === r.gruppo) ultimo.righe.push(r);
    else gruppi.push({ nome: r.gruppo, righe: [r] });
  }
  return gruppi;
}

async function Scheda({
  params,
  searchParams,
}: {
  params: PageProps<"/ricette/[id]">["params"];
  searchParams: PageProps<"/ricette/[id]">["searchParams"];
}) {
  await connection();
  await richiediSessione();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const archiviata = await leggiRicetta(id);
  if (!archiviata) notFound();
  const { ricetta: r } = archiviata;
  // Persone scelte nella ricerca: dosi ricalcolate con gli arrotondamenti da cucina [RF-24, §11.5].
  const richieste = Number((await searchParams).persone);
  const persone = Number.isInteger(richieste) && richieste >= 1 && richieste <= 99 ? richieste : r.porzioni;
  const ricalcolata = persone !== r.porzioni;
  const righe = righePerPersone(r.ingredienti, r.porzioni, persone);

  const dati = [
    NOMI_PORTATE[r.portata],
    formattaPersone(persone),
    r.tempoPreparazioneMin !== null ? `preparazione ${formattaMinuti(r.tempoPreparazioneMin)}` : null,
    r.tempoCotturaMin !== null ? `cottura ${formattaMinuti(r.tempoCotturaMin)}` : null,
  ].filter(Boolean);

  return (
    <article className="flex flex-col gap-8">
      <SegnaAperta id={id} />
      <title>{`${r.titolo} · Che si mangia?`}</title>
      <header className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <h1 className="flex-1 text-[34px] leading-tight font-semibold">{r.titolo}</h1>
          <Cuore id={id} preferito={archiviata.preferito} titolo={r.titolo} grande />
        </div>
        <p className="text-base text-muted-foreground">{dati.join(" · ")}</p>
        {r.tag.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Tag">
            {r.tag.map((t) => (
              <li key={t} className="rounded-full bg-secondary px-3 py-1 text-sm">
                {t}
              </li>
            ))}
          </ul>
        )}
        <Link
          href={`/ricette/${id}/modifica`}
          className="mt-1 flex min-h-12 w-fit items-center gap-2 rounded-full border-[1.5px] border-primary px-5 font-semibold text-primary hover:bg-primary/10"
        >
          <Pencil aria-hidden className="size-4.5" />
          Modifica
        </Link>
      </header>

      <section aria-labelledby="scheda-ingredienti" className="flex flex-col gap-3">
        <h2 id="scheda-ingredienti" className="text-2xl font-medium">
          Ingredienti
        </h2>
        {ricalcolata && (
          <p className="-mt-1 text-sm text-muted-foreground">
            Dosi per {formattaPersone(persone)}: la ricetta è per {formattaPersone(r.porzioni)}.{" "}
            <Link href={`/ricette/${id}`} className="font-semibold text-primary underline-offset-4 hover:underline">
              Dosi originali
            </Link>
          </p>
        )}
        {perGruppo(righe).map((g, i) => (
          <div key={i} className="flex flex-col gap-1">
            {g.nome && <h3 className="mt-2 font-heading text-lg text-primary italic">{g.nome}</h3>}
            <ul className="flex flex-col">
              {g.righe.map((riga, j) => (
                <li key={j} className="flex gap-3 border-b border-dashed border-input py-2.5 text-[17px] last:border-b-0">
                  <span className="w-24 shrink-0 font-semibold">
                    {formattaQuantita(riga)}
                    {riga.arrotondato && (
                      <sup title="Arrotondato" className="ml-0.5 text-xs font-normal text-muted-foreground">
                        ≈<span className="sr-only"> arrotondato</span>
                      </sup>
                    )}
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span>
                      {riga.ingrediente}
                      {riga.nota && <span className="text-muted-foreground">, {riga.nota}</span>}
                      {riga.facoltativo && <em className="text-[15px] text-muted-foreground"> · facoltativo</em>}
                    </span>
                    {riga.valoreOriginale && <span className="text-sm text-muted-foreground">nella ricetta originale: {riga.valoreOriginale}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section aria-labelledby="scheda-passaggi" className="flex flex-col gap-3">
        <h2 id="scheda-passaggi" className="text-2xl font-medium">
          Passaggi
        </h2>
        <ol className="flex flex-col gap-4">
          {r.passaggi.map((p, i) => (
            <li key={i} className="flex gap-3.5">
              <span aria-hidden className="w-6 shrink-0 font-heading text-xl font-semibold text-primary">
                {i + 1}
              </span>
              <p className="flex-1 text-[17px] leading-relaxed whitespace-pre-line">{p}</p>
            </li>
          ))}
        </ol>
      </section>

      {r.note && (
        <section aria-labelledby="scheda-note" className="flex flex-col gap-2 rounded-2xl border bg-card p-5">
          <h2 id="scheda-note" className="text-xl font-medium">
            Note
          </h2>
          <p className="text-base leading-relaxed whitespace-pre-line">{r.note}</p>
        </section>
      )}

      <footer className="flex flex-col gap-3 border-t pt-5 text-sm text-muted-foreground">
        {archiviata.ricettaDiPartenza && (
          <p>
            Nata da{" "}
            <Link href={`/ricette/${archiviata.ricettaDiPartenza.id}`} className="font-semibold text-primary underline-offset-4 hover:underline">
              {archiviata.ricettaDiPartenza.titolo}
            </Link>
          </p>
        )}
        {archiviata.linkOrigine && (
          <p>
            Fonte:{" "}
            <a href={archiviata.linkOrigine} target="_blank" rel="noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline">
              {new URL(archiviata.linkOrigine).hostname}
            </a>
          </p>
        )}
        <EliminaRicetta id={id} titolo={r.titolo} />
      </footer>
    </article>
  );
}

function Caricamento() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <span className="sr-only">Caricamento…</span>
      <div className="h-10 w-3/4 animate-pulse rounded bg-muted" />
      <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
      <div className="h-48 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
