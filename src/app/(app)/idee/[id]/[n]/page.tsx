import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { Segnaposto } from "@/components/segnaposto";
import { leggiRichiestaIdee } from "@/data/idee";

type Props = PageProps<"/idee/[id]/[n]">;

/** Ricetta generata da un'idea [RF-31, RF-32]: provvisoria, la completa il passo 4 della fase 6. */
export default function RicettaGenerataPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
      <Pagina params={params} />
    </Suspense>
  );
}

async function Pagina({ params }: Pick<Props, "params">) {
  await connection();
  await richiediSessione();
  const p = await params;
  const id = Number(p.id);
  const n = Number(p.n);
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(n) || n < 0) notFound();
  const idea = (await leggiRichiestaIdee(id))?.idee[n];
  if (!idea) notFound();
  return <Segnaposto titolo={idea.titolo} descrizione={`${idea.descrizione}. La ricetta completa generata dall'IA arriva con il passo 4.`} fase="fase 6" />;
}
