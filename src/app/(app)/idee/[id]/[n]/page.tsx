import { ChevronLeft, Sparkles } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { statoTettoDelMese } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import { GeneraRicetta } from "@/components/idee/genera-ricetta";
import { CorpoRicetta } from "@/components/ricette/corpo-ricetta";
import { leggiRichiestaIdee } from "@/data/idee";
import { formattaMinuti, NOMI_PORTATE } from "@/domain/formato";
import { dataScadenza, posizioneIdea, proprietaDaClassificazione } from "@/domain/idee";

type Props = PageProps<"/idee/[id]/[n]">;

/** La generazione (con un eventuale secondo tentativo) può richiedere fino a un minuto: vale per l'azione della pagina. */
export const maxDuration = 300;

/** Ricetta generata da un'idea [RF-31, RF-32, D97]: cucina subito senza salvarla, oppure salva passando dalla revisione. */
export default function RicettaGenerataPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
      <Pagina params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Pagina({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await connection();
  await richiediSessione();
  const pos = posizioneIdea(await params);
  if (!pos) notFound();
  const { id, indice } = pos;
  const sp = await searchParams;
  const richiesta = await leggiRichiestaIdee(id);
  const idea = richiesta?.idee[indice];
  if (!richiesta || !idea) notFound();
  const generata = richiesta.ricette[String(indice)];
  // Salvata nel ricettario: da qui in poi vale la ricetta dell'archivio [D56].
  if (generata?.salvataCome) redirect(`/ricette/${generata.salvataCome}`);

  const daRecenti = sp.da === "recenti";
  const indietro = (
    <Link href={daRecenti ? "/idee" : "/cosa-cucino"} className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary">
      <ChevronLeft aria-hidden className="size-5" />
      {daRecenti ? "Idee recenti" : "Le idee"}
    </Link>
  );

  if (!generata) {
    const tetto = await statoTettoDelMese();
    return (
      <article className="flex flex-col gap-5">
        <title>{`${idea.titolo} · Che si mangia?`}</title>
        {indietro}
        <header className="flex flex-col gap-2">
          <h1 className="text-[30px] leading-tight font-semibold">{idea.titolo}</h1>
          <p className="text-base text-muted-foreground">{idea.descrizione}</p>
        </header>
        <GeneraRicetta id={id} indice={indice} tetto={tetto} />
      </article>
    );
  }

  const r = generata.ricetta;
  const { restrizioni } = richiesta.parametri.filtri;
  const richieste = Number(sp.persone);
  const persone = Number.isInteger(richieste) && richieste >= 1 && richieste <= 99 ? richieste : r.porzioni;
  const dati = [
    NOMI_PORTATE[r.portata],
    r.tempoPreparazioneMin !== null ? `preparazione ${formattaMinuti(r.tempoPreparazioneMin)}` : null,
    r.tempoCotturaMin !== null ? `cottura ${formattaMinuti(r.tempoCotturaMin)}` : null,
  ].filter(Boolean);

  return (
    <article data-largo className="flex flex-col gap-6">
      <title>{`${r.titolo} · Che si mangia?`}</title>
      {indietro}
      <p className="flex items-start gap-2.5 rounded-xl bg-secondary px-3.5 py-3 text-sm leading-snug text-foreground/80">
        <Sparkles aria-hidden className="mt-0.5 size-4.5 shrink-0 text-primary" strokeWidth={1.8} />
        <span>
          <strong className="text-foreground">Creata dall&apos;IA, non ancora salvata.</strong> Resta in «Idee recenti» fino al {dataScadenza(richiesta.creataIl)}.
        </span>
      </p>
      <header className="flex flex-col gap-2">
        <h1 className="text-[32px] leading-tight font-semibold lg:text-[38px]">{r.titolo}</h1>
        <p className="text-base text-muted-foreground">{dati.join(" · ")}</p>
      </header>

      <CorpoRicetta
        cucina={`/idee/${id}/${indice}/cucina`}
        etichettaCucina="Cucina subito"
        ricetta={r}
        proprietaRighe={proprietaDaClassificazione(r, generata.classificazione)}
        personeIniziali={persone}
        restrizioni={restrizioni}
      >
        <Link
          href={`/idee/${id}/${indice}/salva`}
          className="flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-primary text-base font-semibold text-primary hover:bg-primary/10"
        >
          Salva nel ricettario
        </Link>
        <p className="text-center text-[13px] text-muted-foreground">Cucinando senza salvarla, spunte e persone restano su questo dispositivo.</p>
      </CorpoRicetta>
    </article>
  );
}
