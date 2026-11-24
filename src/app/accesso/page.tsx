import type { Metadata } from "next";
import { Suspense } from "react";
import { AccediConGoogle, ErroreAccesso } from "./accedi";

export const metadata: Metadata = { title: "Accesso · Che si mangia?" };

export default function AccessoPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-5 py-12">
      <section className="flex w-full max-w-sm flex-col gap-8">
        <header className="flex flex-col gap-1.5">
          <p className="text-[13px] tracking-[0.14em] text-muted-foreground uppercase">
            Il ricettario di casa
          </p>
          <h1 className="text-4xl leading-tight font-semibold">Che si mangia?</h1>
        </header>
        <Suspense>
          <ErroreAccesso />
        </Suspense>
        <AccediConGoogle />
      </section>
    </main>
  );
}
