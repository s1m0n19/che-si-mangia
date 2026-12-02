import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { ElencoIngredienti } from "@/components/ingredienti/elenco";
import { GuscioIngredienti } from "@/components/ingredienti/guscio";
import { datiElenco, usiPerFamiglia } from "@/data/gestione-ingredienti";
import { vistaElenco, vociRicerca } from "@/domain/gestione-ingredienti";

export const metadata: Metadata = { title: "Ingredienti · Che si mangia?" };

/** Sezione Ingredienti [RF-62]: elenco sempre presente (a sinistra da schermo grande), schede a destra. */
export default function IngredientiLayout({ children }: LayoutProps<"/impostazioni/ingredienti">) {
  return (
    <Suspense fallback={<Caricamento />}>
      <Contenuto>{children}</Contenuto>
    </Suspense>
  );
}

async function Contenuto({ children }: { children: React.ReactNode }) {
  await connection();
  await richiediSessione();
  const [d, usi] = await Promise.all([datiElenco(), usiPerFamiglia()]);
  return <GuscioIngredienti elenco={<ElencoIngredienti categorie={vistaElenco(d, usi)} voci={vociRicerca(d)} />}>{children}</GuscioIngredienti>;
}

function Caricamento() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <span className="sr-only">Caricamento…</span>
      <div className="h-10 w-1/2 animate-pulse rounded bg-muted" />
      <div className="h-12 animate-pulse rounded-xl bg-muted" />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-13 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}
