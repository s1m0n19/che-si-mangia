import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { ModalitaCucina } from "@/components/cucina/modalita-cucina";
import { leggiStatoCottura } from "@/data/cucina";
import { leggiRicetta } from "@/data/ricette";
import { leggiRestrizioni, spunteValide } from "@/domain/cucina";

type Props = PageProps<"/ricette/[id]/cucina">;

/** Modalità cucina [SPEC §6.5]: a tutto schermo, senza navigazione. */
export default function CucinaPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh animate-pulse bg-muted/40" aria-busy="true" />}>
      <Contenuto params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenuto({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await connection();
  await richiediSessione();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const sp = await searchParams;
  const [archiviata, stato] = await Promise.all([leggiRicetta(id), leggiStatoCottura(id)]);
  if (!archiviata) notFound();
  const r = archiviata.ricetta;
  // Persone: quelle passate dalla pagina ricetta, altrimenti quelle della cottura di oggi, altrimenti la ricetta.
  const richieste = Number(sp.persone);
  const persone = Number.isInteger(richieste) && richieste >= 1 && richieste <= 99 ? richieste : (stato?.persone ?? r.porzioni);
  return (
    <>
      <title>{`${r.titolo} · In cucina · Che si mangia?`}</title>
      <ModalitaCucina
        salvataggio={{ tipo: "archivio", id }}
        uscita={`/ricette/${id}`}
        ricetta={r}
        proprietaRighe={archiviata.proprietaRighe}
        restrizioni={leggiRestrizioni(sp.senza)}
        iniziale={{
          persone,
          ingredientiSpuntati: spunteValide(stato?.ingredientiSpuntati ?? [], r.ingredienti.length),
          passaggiSpuntati: spunteValide(stato?.passaggiSpuntati ?? [], r.passaggi.length),
        }}
      />
    </>
  );
}
