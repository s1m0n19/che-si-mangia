import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { SchedaVariante } from "@/components/ingredienti/scheda-variante";
import { datiElenco } from "@/data/gestione-ingredienti";
import { CaricamentoScheda } from "../../caricamento";

export const metadata: Metadata = { title: "Variante nuova · Ingredienti · Che si mangia?" };

/** Variante nuova in una famiglia: /impostazioni/ingredienti/varianti/nuova?famiglia=ID */
export default function NuovaVariantePage({ searchParams }: PageProps<"/impostazioni/ingredienti/varianti/nuova">) {
  return (
    <Suspense fallback={<CaricamentoScheda />}>
      <Contenuto searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenuto({ searchParams }: { searchParams: PageProps<"/impostazioni/ingredienti/varianti/nuova">["searchParams"] }) {
  await connection();
  await richiediSessione();
  const famigliaId = Number((await searchParams).famiglia);
  const d = await datiElenco();
  if (!d.famiglie.some((f) => f.id === famigliaId)) notFound();
  return <SchedaVariante id={null} famigliaId={famigliaId} dati={d} ricette={[]} />;
}
