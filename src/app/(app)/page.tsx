import { ChevronRight, CookingPot } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Promemoria } from "@/components/export/promemoria-server";
import { SezioniHome } from "@/components/home/sezioni";
import { RigaSpesa } from "@/components/spesa/riga-home";
import { Saluto } from "@/components/saluto";

/**
 * Home [RF-50, D43]: in alto gli accessi rapidi ("Cosa cucino?", l'azione principale, e la lista della
 * spesa), poi il promemoria della copia [RF-73] se serve, "In corso oggi" e "Aperte di recente".
 */
export default function CucinoPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <p className="text-[12px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">Che si mangia?</p>
        <h1 className="text-[32px] leading-tight font-semibold sm:text-4xl">
          <Saluto />
        </h1>
      </header>

      <section aria-label="Accessi rapidi" className="flex flex-col gap-3">
        <Link
          href="/cosa-cucino"
          className="group flex items-center gap-4 rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm transition-[filter] hover:brightness-[1.05] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none sm:p-6"
        >
          <span aria-hidden className="flex size-13 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15">
            <CookingPot className="size-7" strokeWidth={1.7} />
          </span>
          <span className="flex flex-1 flex-col gap-1">
            <span className="font-heading text-[26px] leading-tight font-semibold sm:text-[28px]">Cosa cucino?</span>
            <span className="text-[15px] leading-snug opacity-90">Dimmi cosa hai, ti propongo cosa preparare</span>
          </span>
          <ChevronRight aria-hidden className="size-6 shrink-0 transition-transform group-hover:translate-x-0.5" strokeWidth={2} />
        </Link>
        <Suspense fallback={<div className="h-16 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
          <RigaSpesa />
        </Suspense>
      </section>

      <Suspense>
        <Promemoria />
      </Suspense>

      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
        <SezioniHome />
      </Suspense>
    </div>
  );
}
