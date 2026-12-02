import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { SchedaFamiglia } from "@/components/ingredienti/scheda-famiglia";
import { datiElenco } from "@/data/gestione-ingredienti";
import { CaricamentoScheda } from "../../caricamento";

export const metadata: Metadata = { title: "Famiglia nuova · Ingredienti · Che si mangia?" };

export default function NuovaFamigliaPage() {
  return (
    <Suspense fallback={<CaricamentoScheda />}>
      <Contenuto />
    </Suspense>
  );
}

async function Contenuto() {
  await connection();
  await richiediSessione();
  return <SchedaFamiglia id={null} dati={await datiElenco()} usi={0} />;
}
