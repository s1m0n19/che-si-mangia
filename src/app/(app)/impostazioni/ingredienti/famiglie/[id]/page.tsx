import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { SchedaFamiglia } from "@/components/ingredienti/scheda-famiglia";
import { datiElenco, usiPerFamiglia } from "@/data/gestione-ingredienti";
import { CaricamentoScheda } from "../../caricamento";

export default function FamigliaPage({ params }: PageProps<"/impostazioni/ingredienti/famiglie/[id]">) {
  return (
    <Suspense fallback={<CaricamentoScheda />}>
      <Contenuto params={params} />
    </Suspense>
  );
}

async function Contenuto({ params }: { params: PageProps<"/impostazioni/ingredienti/famiglie/[id]">["params"] }) {
  await connection();
  await richiediSessione();
  const id = Number((await params).id);
  const [d, usi] = await Promise.all([datiElenco(), usiPerFamiglia()]);
  const f = d.famiglie.find((x) => x.id === id);
  if (!f) notFound();
  return (
    <>
      <title>{`${f.nome} · Ingredienti · Che si mangia?`}</title>
      <SchedaFamiglia key={`${f.id}-${f.nome}`} id={f.id} dati={d} usi={usi[f.id] ?? 0} />
    </>
  );
}
