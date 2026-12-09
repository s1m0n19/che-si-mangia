import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { CaricamentoRevisione } from "@/components/revisione/caricamento";
import { Revisione } from "@/components/revisione/revisione";
import { leggiRichiestaIdee } from "@/data/idee";
import { elencoPerRevisione } from "@/data/ingredienti";
import { tagUsati } from "@/data/ricette";
import { posizioneIdea } from "@/domain/idee";
import { proposteIngredientiNuovi } from "@/domain/proposte";
import { nomiRiconosciuti } from "@/domain/suggerimenti";

export const metadata: Metadata = { title: "Salva ricetta · Che si mangia?" };

type Props = PageProps<"/idee/[id]/[n]/salva">;

/** "Salva nel ricettario" [RF-32, CA-07]: revisione precompilata con il riepilogo degli ingredienti nuovi [D95]. */
export default function SalvaIdeaPage({ params }: Props) {
  return (
    <Suspense fallback={<CaricamentoRevisione />}>
      <Contenuto params={params} />
    </Suspense>
  );
}

async function Contenuto({ params }: Pick<Props, "params">) {
  await connection();
  await richiediSessione();
  const pos = posizioneIdea(await params);
  if (!pos) notFound();
  const [richiesta, elenco, tag] = await Promise.all([leggiRichiestaIdee(pos.id), elencoPerRevisione(), tagUsati()]);
  const generata = richiesta?.ricette[String(pos.indice)];
  if (!generata) redirect(`/idee/${pos.id}/${pos.indice}`);
  if (generata.salvataCome) redirect(`/ricette/${generata.salvataCome}`);
  const { ricetta, classificazione } = generata;
  return (
    <Revisione
      iniziale={ricetta}
      modo={{ tipo: "nuova", origine: "ia", linkOrigine: null, ricettaDiPartenzaId: null, idea: pos }}
      elenco={elenco}
      tagUsati={tag}
      indietro={`/idee/${pos.id}/${pos.indice}`}
      proposte={proposteIngredientiNuovi(ricetta, classificazione, nomiRiconosciuti(elenco.voci), elenco.famiglie, elenco.voci)}
      avviso="Creata dall'IA: controlla dosi, ingredienti e passaggi prima di salvare."
    />
  );
}
