import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { CaricamentoRevisione } from "@/components/revisione/caricamento";
import { Revisione } from "@/components/revisione/revisione";
import { elencoPerRevisione } from "@/data/ingredienti";
import { tagUsati } from "@/data/ricette";

export const metadata: Metadata = { title: "Nuova ricetta · Che si mangia?" };

/** "Compila a mano" [RF-10, CA-08]: la revisione vuota, senza IA. */
export default function NuovaRicettaPage() {
  return (
    <Suspense fallback={<CaricamentoRevisione />}>
      <Contenuto />
    </Suspense>
  );
}

async function Contenuto() {
  await connection();
  await richiediSessione();
  const [elenco, tag] = await Promise.all([elencoPerRevisione(), tagUsati()]);
  return (
    <Revisione
      iniziale={null}
      modo={{ tipo: "nuova", origine: "manuale", linkOrigine: null, ricettaDiPartenzaId: null }}
      elenco={elenco}
      tagUsati={tag}
      indietro="/aggiungi"
    />
  );
}
