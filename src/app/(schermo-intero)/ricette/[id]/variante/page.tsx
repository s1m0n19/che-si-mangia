import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { CaricamentoRevisione } from "@/components/revisione/caricamento";
import { RevisioneVariante } from "@/components/varianti/revisione-variante";
import { elencoPerRevisione } from "@/data/ingredienti";
import { leggiRicetta, tagUsati } from "@/data/ricette";

export const metadata: Metadata = { title: "Variante · Che si mangia?" };

type Props = PageProps<"/ricette/[id]/variante">;

/** Revisione della variante appena preparata dall'IA [CA-11]. */
export default function VariantePage({ params }: Props) {
  return (
    <Suspense fallback={<CaricamentoRevisione />}>
      <Contenuto params={params} />
    </Suspense>
  );
}

async function Contenuto({ params }: Pick<Props, "params">) {
  await connection();
  await richiediSessione();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [archiviata, elenco, tag] = await Promise.all([leggiRicetta(id), elencoPerRevisione(), tagUsati()]);
  if (!archiviata) notFound();
  return <RevisioneVariante id={id} elenco={elenco} tagUsati={tag} />;
}
