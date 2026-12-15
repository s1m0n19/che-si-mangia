import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { Ripristino } from "@/components/export/ripristino";
import { SezioneCopia } from "@/components/export/sezione-copia";
import { copiaDaRifare, descriviUltimoExport, nomeFileExport } from "@/domain/esportazione";
import { statoCopia } from "@/export/leggi";

export const metadata: Metadata = { title: "Export e ripristino · Che si mangia?" };

/** Export e ripristino [RF-70…73, ARCHITETTURA §5]: copia completa, schema.org, ripristino da file. */
export default function ExportPage() {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/impostazioni" className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary">
        <ChevronLeft aria-hidden className="size-5" />
        Impostazioni
      </Link>
      <h1 className="text-[32px] leading-tight font-semibold">Export e ripristino</h1>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
        <Contenuto />
      </Suspense>
      <Ripristino />
      <p className="rounded-lg bg-secondary px-3 py-2.5 text-[13px] leading-snug text-muted-foreground">
        Non sono nella copia: idee recenti, consumi dell&apos;IA, spunte della cucina di oggi e lista della spesa (che il ripristino svuota). Il database ha anche i backup automatici del fornitore.
      </p>
    </div>
  );
}

async function Contenuto() {
  await connection();
  await richiediSessione();
  const adesso = new Date();
  const { ultimoExportIl, ricette } = await statoCopia();
  const vecchia = copiaDaRifare(ultimoExportIl, adesso, ricette);
  const ultima = descriviUltimoExport(ultimoExportIl, adesso) ?? "Nessuna copia finora";

  return <SezioneCopia ultima={ultima} vecchia={vecchia} ricette={ricette} nomeFile={nomeFileExport(adesso)} />;
}
