import { ChevronLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { statoTettoDelMese } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import { CorpoRicetta, PersoneRicetta } from "@/components/ricette/corpo-ricetta";
import { Cuore } from "@/components/ricette/cuore";
import { EliminaRicetta } from "@/components/ricette/elimina-ricetta";
import { InviaRicetta } from "@/components/ricette/invia-ricetta";
import { SegnaAperta } from "@/components/ricette/segna-aperta";
import { AggiungiSpesa } from "@/components/spesa/aggiungi-spesa";
import { ChiediVariante } from "@/components/varianti/chiedi-variante";
import { leggiStatoCottura } from "@/data/cucina";
import { leggiRicetta } from "@/data/ricette";
import { baseFissaPerSpesa, righeRicettaPerSpesa } from "@/data/spesa";
import { leggiRestrizioni } from "@/domain/cucina";
import { formattaMinuti, NOMI_PORTATE } from "@/domain/formato";

type Props = PageProps<"/ricette/[id]">;

/** "Chiedi una variante" e "Non ce l'ho" chiamano l'IA da questa pagina (fino a un minuto, con un eventuale secondo tentativo). */
export const maxDuration = 300;

/** Pagina ricetta [SPEC §6.5, D46]: porzioni regolabili, "Cucina", Invia, Modifica, Elimina. */
export default function RicettaPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<Caricamento />}>
      <Pagina params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Pagina({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await connection();
  await richiediSessione();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const sp = await searchParams;
  const [archiviata, stato, tetto, perSpesa, base] = await Promise.all([leggiRicetta(id), leggiStatoCottura(id), statoTettoDelMese(), righeRicettaPerSpesa(id), baseFissaPerSpesa()]);
  if (!archiviata) notFound();
  const { ricetta: r } = archiviata;

  // Persone: quelle scelte nella ricerca, altrimenti quelle della cottura di oggi, altrimenti la ricetta.
  const richieste = Number(sp.persone);
  const persone = Number.isInteger(richieste) && richieste >= 1 && richieste <= 99 ? richieste : (stato?.persone ?? r.porzioni);
  const restrizioni = leggiRestrizioni(sp.senza);
  const daRicerca = sp.da === "cerca";

  const dati = [
    NOMI_PORTATE[r.portata],
    r.tempoPreparazioneMin !== null ? `preparazione ${formattaMinuti(r.tempoPreparazioneMin)}` : null,
    r.tempoCotturaMin !== null ? `cottura ${formattaMinuti(r.tempoCotturaMin)}` : null,
  ].filter(Boolean);

  return (
    <PersoneRicetta iniziali={persone}>
      <article data-largo className="flex flex-col gap-7">
        <SegnaAperta id={id} />
        <title>{`${r.titolo} · Che si mangia?`}</title>
        <Link href={daRicerca ? "/cosa-cucino" : "/ricette"} className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary">
          <ChevronLeft aria-hidden className="size-5" />
          {daRicerca ? "Cosa cucino?" : "Ricette"}
        </Link>

        <header className="flex flex-col gap-3">
          <div className="flex items-start gap-1">
            <h1 className="mr-2 flex-1 text-[34px] leading-tight font-semibold lg:text-[38px]">{r.titolo}</h1>
            <InviaRicetta ricetta={r} />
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
        </header>

        <CorpoRicetta cucina={`/ricette/${id}/cucina`} ricetta={r} proprietaRighe={archiviata.proprietaRighe} personeIniziali={persone} restrizioni={restrizioni} sostituzioni={{ id, titolo: r.titolo, tetto }}>
          {perSpesa && <AggiungiSpesa id={id} titolo={r.titolo} porzioni={r.porzioni} righe={perSpesa.righe} base={base} />}
        </CorpoRicetta>

        <footer className="flex flex-col gap-4 border-t pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/ricette/${id}/modifica`} className="flex min-h-12 items-center gap-2 rounded-full border-[1.5px] border-primary px-5 font-semibold text-primary hover:bg-primary/10">
              <Pencil aria-hidden className="size-4.5" />
              Modifica
            </Link>
            <ChiediVariante id={id} titolo={r.titolo} tetto={tetto} />
            <span className="flex-1" />
            <EliminaRicetta id={id} titolo={r.titolo} />
          </div>
          {(archiviata.ricettaDiPartenza || archiviata.linkOrigine) && (
            <div className="flex flex-col gap-1 text-sm text-muted-foreground">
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
            </div>
          )}
        </footer>
      </article>
    </PersoneRicetta>
  );
}

function Caricamento() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <span className="sr-only">Caricamento…</span>
      <div className="h-10 w-3/4 animate-pulse rounded bg-muted" />
      <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
      <div className="h-32 animate-pulse rounded-2xl bg-muted" />
      <div className="h-48 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
