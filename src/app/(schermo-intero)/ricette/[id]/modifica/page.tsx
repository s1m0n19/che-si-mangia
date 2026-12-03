import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { CaricamentoRevisione } from "@/components/revisione/caricamento";
import { Revisione } from "@/components/revisione/revisione";
import { elencoPerRevisione } from "@/data/ingredienti";
import { leggiRicetta, tagUsati } from "@/data/ricette";

export const metadata: Metadata = { title: "Modifica ricetta · Che si mangia?" };

/** Modifica: la revisione precompilata, con "Aggiorna questa" e "Salva come nuova" [RF-14]. */
export default function ModificaPage({ params }: PageProps<"/ricette/[id]/modifica">) {
  return (
    <Suspense fallback={<CaricamentoRevisione />}>
      <Contenuto params={params} />
    </Suspense>
  );
}

async function Contenuto({ params }: { params: PageProps<"/ricette/[id]/modifica">["params"] }) {
  await connection();
  await richiediSessione();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [archiviata, elenco, tag] = await Promise.all([leggiRicetta(id), elencoPerRevisione(), tagUsati()]);
  if (!archiviata) notFound();
  return <Revisione iniziale={archiviata.ricetta} modo={{ tipo: "modifica", id }} elenco={elenco} tagUsati={tag} indietro={`/ricette/${id}`} />;
}
