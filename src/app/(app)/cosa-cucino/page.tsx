import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { statoTettoDelMese } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import { CosaCucino } from "@/components/ricerca/cosa-cucino";
import { numeroIdeeRecenti } from "@/data/idee";
import { datiRicerca } from "@/data/ricerca";

export const metadata: Metadata = { title: "Cosa cucino? · Che si mangia?" };

/**
 * "Cosa cucino?" [SPEC §6.3, §11]: la ricerca gira nel browser sulla copia dei dati, senza IA;
 * l'IA si chiama solo con "Proponimi qualcosa di nuovo" [RF-30, RF-35].
 */
export default function CosaCucinoPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
      <Contenuto />
    </Suspense>
  );
}

async function Contenuto() {
  await connection();
  await richiediSessione();
  const [dati, tetto, recenti] = await Promise.all([datiRicerca(), statoTettoDelMese(), numeroIdeeRecenti()]);
  return <CosaCucino dati={dati} tetto={tetto} recenti={recenti} />;
}
