import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { statoTettoDelMese } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import { InserimentoTesto } from "@/components/aggiungi/inserimento-testo";
import { CaricamentoRevisione } from "@/components/revisione/caricamento";
import { elencoPerRevisione } from "@/data/ingredienti";
import { tagUsati } from "@/data/ricette";

export const metadata: Metadata = { title: "Incolla testo · Che si mangia?" };

/** L'IA può impiegare fino a un minuto e ritentare una volta: vale anche per l'azione server della pagina. */
export const maxDuration = 300;

export default function IncollaTestoPage() {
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
  return <InserimentoTesto elenco={elenco} tagUsati={tag} tetto={{ spesaEur: tetto.spesaEur, tettoEur: tetto.tettoEur, livello: tetto.livello, riapre: tetto.riapre }} />;
}
