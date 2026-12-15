import { ChevronRight, CookingPot } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Promemoria } from "@/components/export/promemoria-server";
import { SezioniHome } from "@/components/home/sezioni";
import { RigaSpesa } from "@/components/spesa/riga-home";
import { Saluto } from "@/components/saluto";

/** Home [RF-50, D43]: il grande pulsante "Cosa cucino?", la lista della spesa, il promemoria della copia [RF-73], poi "In corso oggi" e "Aperte di recente". */
export default function CucinoPage() {
  return (
    <div className="flex flex-col gap-7">
      <header className="flex flex-col gap-1.5">
        <p className="text-[13px] tracking-[0.14em] text-muted-foreground uppercase">Che si mangia?</p>
        <h1 className="text-4xl leading-tight font-semibold">
          <Saluto />
        </h1>
      </header>
      <Link
        href="/cosa-cucino"
        className="flex items-center gap-4 rounded-2xl bg-primary px-5 py-5.5 text-primary-foreground shadow-md transition-opacity hover:opacity-95"
      >
        <CookingPot aria-hidden className="size-8 shrink-0" strokeWidth={1.7} />
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="font-heading text-[25px] font-semibold">Cosa cucino?</span>
          <span className="text-[15px]">Dimmi cosa hai, ti propongo cosa preparare</span>
        </span>
        <ChevronRight aria-hidden className="size-5.5 shrink-0" strokeWidth={2} />
      </Link>
      <Suspense fallback={<div className="-mt-3 h-14 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
        <RigaSpesa />
      </Suspense>
      <Suspense>
        <Promemoria />
      </Suspense>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
        <SezioniHome />
      </Suspense>
    </div>
  );
}
