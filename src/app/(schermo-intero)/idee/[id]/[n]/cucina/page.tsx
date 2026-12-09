import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { CucinaLocale } from "@/components/cucina/cucina-locale";
import { leggiRichiestaIdee } from "@/data/idee";
import { leggiRestrizioni } from "@/domain/cucina";
import { posizioneIdea, proprietaDaClassificazione } from "@/domain/idee";

type Props = PageProps<"/idee/[id]/[n]/cucina">;

/** Modalità cucina di una ricetta generata e non salvata [RF-32, D97]: stato solo su questo dispositivo. */
export default function CucinaIdeaPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh animate-pulse bg-muted/40" aria-busy="true" />}>
      <Contenuto params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenuto({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await connection();
  await richiediSessione();
  const pos = posizioneIdea(await params);
  if (!pos) notFound();
  const sp = await searchParams;
  const generata = (await leggiRichiestaIdee(pos.id))?.ricette[String(pos.indice)];
  // Senza ricetta generata si torna all'idea (che la genera); una volta salvata vale quella dell'archivio.
  if (!generata) redirect(`/idee/${pos.id}/${pos.indice}`);
  if (generata.salvataCome) redirect(`/ricette/${generata.salvataCome}/cucina`);
  const r = generata.ricetta;
  const richieste = Number(sp.persone);
  return (
    <>
      <title>{`${r.titolo} · In cucina · Che si mangia?`}</title>
      <CucinaLocale
        chiave={`che-si-mangia:cucina-idea:${pos.id}-${pos.indice}`}
        uscita={`/idee/${pos.id}/${pos.indice}`}
        ricetta={r}
        proprietaRighe={proprietaDaClassificazione(r, generata.classificazione)}
        persone={Number.isInteger(richieste) && richieste >= 1 && richieste <= 99 ? richieste : null}
        restrizioni={leggiRestrizioni(sp.senza)}
      />
    </>
  );
}
