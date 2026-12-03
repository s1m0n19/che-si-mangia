import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { statoTettoDelMese } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import { InserimentoLink } from "@/components/aggiungi/inserimento-link";
import { CaricamentoRevisione } from "@/components/revisione/caricamento";
import { elencoPerRevisione } from "@/data/ingredienti";
import { tagUsati } from "@/data/ricette";

export const metadata: Metadata = { title: "Incolla link · Che si mangia?" };

/** Scaricamento della pagina più IA (con un tentativo in più): vale anche per l'azione server della pagina. */
export const maxDuration = 300;

export default function IncollaLinkPage() {
  return (
    <Suspense fallback={<CaricamentoRevisione />}>
      <Contenuto />
    </Suspense>
  );
}

async function Contenuto() {
  await connection();
  await richiediSessione();
  const [elenco, tag, tetto] = await Promise.all([elencoPerRevisione(), tagUsati(), statoTettoDelMese()]);
  return <InserimentoLink elenco={elenco} tagUsati={tag} tetto={{ spesaEur: tetto.spesaEur, tettoEur: tetto.tettoEur, livello: tetto.livello, riapre: tetto.riapre }} />;
}
