import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { SchedaVariante } from "@/components/ingredienti/scheda-variante";
import { datiElenco, ricetteConVariante } from "@/data/gestione-ingredienti";
import { CaricamentoScheda } from "../../caricamento";

export default function VariantePage({ params }: PageProps<"/impostazioni/ingredienti/varianti/[id]">) {
  return (
    <Suspense fallback={<CaricamentoScheda />}>
      <Contenuto params={params} />
    </Suspense>
  );
}

async function Contenuto({ params }: { params: PageProps<"/impostazioni/ingredienti/varianti/[id]">["params"] }) {
  await connection();
  await richiediSessione();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [d, ricette] = await Promise.all([datiElenco(), ricetteConVariante(id)]);
  const v = d.varianti.find((x) => x.id === id);
  if (!v) notFound();
  return (
    <>
      <title>{`${v.nome} · Ingredienti · Che si mangia?`}</title>
      <SchedaVariante key={`${v.id}-${v.familyId}`} id={v.id} famigliaId={v.familyId} dati={d} ricette={ricette} />
    </>
  );
}
