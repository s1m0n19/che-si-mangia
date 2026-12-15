import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { statoTettoDelMese } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import { InserimentoFoto } from "@/components/aggiungi/inserimento-foto";
import { CaricamentoRevisione } from "@/components/revisione/caricamento";
import { elencoPerRevisione } from "@/data/ingredienti";
import { tagUsati } from "@/data/ricette";

export const metadata: Metadata = { title: "Da foto o screenshot · Che si mangia?" };

/** "Da foto o screenshot" (fase 9, D96): immagini → IA → revisione precompilata. */
export default function DaFotoPage() {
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
  return <InserimentoFoto elenco={elenco} tagUsati={tag} tetto={{ spesaEur: tetto.spesaEur, tettoEur: tetto.tettoEur, livello: tetto.livello, riapre: tetto.riapre }} />;
}
