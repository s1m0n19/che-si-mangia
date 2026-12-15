import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { statoTettoDelMese } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import { DifficoltaEsistenti } from "@/components/impostazioni/difficolta-esistenti";
import { ricetteSenzaDifficolta } from "@/data/classificazione";

export const metadata: Metadata = { title: "Difficoltà e attrezzi · Che si mangia?" };

/** Le proposte arrivano dall'IA a gruppi (fino a un minuto ciascuno). */
export const maxDuration = 300;

/** Difficoltà e attrezzi per le ricette già in archivio (fase 9). */
export default function DifficoltaPage() {
  return (
    <div className="flex flex-col gap-5">
      <Link href="/impostazioni" className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary">
        <ChevronLeft aria-hidden className="size-5" />
        Impostazioni
      </Link>
      <h1 className="text-[30px] leading-tight font-semibold">Difficoltà e attrezzi</h1>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
        <Contenuto />
      </Suspense>
    </div>
  );
}

async function Contenuto() {
  await connection();
  await richiediSessione();
  const [ricette, tetto] = await Promise.all([ricetteSenzaDifficolta(), statoTettoDelMese()]);
  return <DifficoltaEsistenti ricette={ricette} tetto={tetto} />;
}
