import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { ListaSpesa } from "@/components/spesa/lista-spesa";
import { leggiLista } from "@/data/spesa";

export const metadata: Metadata = { title: "Lista della spesa · Che si mangia?" };

/** Lista della spesa (fase 8, D101): unica, uguale su tutti i dispositivi. */
export default function SpesaPage() {
  return (
    <div className="flex flex-col gap-4">
      <Link href="/" className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary">
        <ChevronLeft aria-hidden className="size-5" />
        Cucino
      </Link>
      <h1 className="text-[32px] leading-tight font-semibold">Lista della spesa</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
        <Contenuto />
      </Suspense>
    </div>
  );
}

async function Contenuto() {
  await connection();
  await richiediSessione();
  return <ListaSpesa voci={await leggiLista()} />;
}
