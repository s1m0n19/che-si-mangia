import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { ElencoRecenti } from "@/components/idee/elenco-recenti";
import { richiesteRecenti } from "@/data/idee";

export const metadata: Metadata = { title: "Idee recenti · Che si mangia?" };

/** "Idee recenti" [RF-33, D56]: idee e ricette dell'IA non salvate degli ultimi 7 giorni. */
export default function IdeeRecentiPage() {
  return (
    <section className="flex flex-col gap-5">
      <Link href="/cosa-cucino" className="-ml-1.5 flex min-h-11 items-center gap-1 self-start text-base font-semibold text-primary">
        <ChevronLeft aria-hidden className="size-5" strokeWidth={2} />
        Cosa cucino?
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-[32px] leading-tight font-semibold">Idee recenti</h1>
        <p className="text-sm text-muted-foreground">Idee e ricette dell&apos;IA non salvate: restano 7 giorni.</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
        <Elenco />
      </Suspense>
    </section>
  );
}

async function Elenco() {
  await connection();
  await richiediSessione();
  return <ElencoRecenti richieste={await richiesteRecenti()} adesso={new Date()} />;
}
