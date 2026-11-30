import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { ElencoRicette } from "@/components/ricette/elenco-ricette";
import { elencoRicette, tagUsati } from "@/data/ricette";

export const metadata: Metadata = { title: "Ricette · Che si mangia?" };

export default function RicettePage() {
  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] tracking-[0.14em] text-muted-foreground uppercase">Che si mangia?</p>
          <h1 className="text-4xl leading-tight font-semibold">Ricette</h1>
        </div>
        <Link
          href="/aggiungi"
          aria-label="Aggiungi una ricetta"
          className="flex size-12 items-center justify-center rounded-full border-[1.5px] border-primary text-primary hover:bg-primary/10"
        >
          <Plus aria-hidden className="size-5.5" />
        </Link>
      </header>
      <Suspense fallback={<Caricamento />}>
        <Contenuto />
      </Suspense>
    </section>
  );
}

async function Contenuto() {
  await connection();
  await richiediSessione();
  const [ricette, tag] = await Promise.all([elencoRicette(), tagUsati()]);
  return <ElencoRicette ricette={ricette} tag={tag.map((t) => t.nome)} />;
}

function Caricamento() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <span className="sr-only">Caricamento…</span>
      <div className="h-12 animate-pulse rounded-xl bg-muted" />
      <div className="h-11 w-3/4 animate-pulse rounded-full bg-muted" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}
