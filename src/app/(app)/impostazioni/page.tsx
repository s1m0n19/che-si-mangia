import { Archive, ChevronRight, Download, Gauge, PenLine, Sprout } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { Esci } from "@/components/esci";
import { ricetteSenzaDifficolta } from "@/data/classificazione";
import { datiElenco } from "@/data/gestione-ingredienti";
import { copiaDaRifare, descriviUltimoExport } from "@/domain/esportazione";
import { statoCopia } from "@/export/leggi";

export const metadata: Metadata = { title: "Impostazioni · Che si mangia?" };


/** Impostazioni [SPEC §6.7, §10.1]. */
export default function ImpostazioniPage() {
  return (
    <div className="flex flex-col gap-7">
      <header className="flex flex-col gap-1.5">
        <p className="text-[13px] tracking-[0.14em] text-muted-foreground uppercase">Che si mangia?</p>
        <h1 className="text-4xl leading-tight font-semibold">Impostazioni</h1>
      </header>

      <nav aria-label="Impostazioni" className="flex flex-col overflow-hidden rounded-2xl border bg-card">
        <Link href="/impostazioni/ingredienti" className="flex min-h-16 items-center gap-3.5 border-b px-4 py-3.5 hover:bg-secondary/50">
          <Sprout aria-hidden className="size-6 shrink-0 text-primary" strokeWidth={1.8} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-[19px] font-semibold">Ingredienti</span>
            <span className="text-sm text-muted-foreground">
              <Suspense fallback="Famiglie, varianti, sinonimi e proprietà">
                <Conteggi />
              </Suspense>
            </span>
          </span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        <Link href="/impostazioni/base-fissa" className="flex min-h-16 items-center gap-3.5 border-b px-4 py-3.5 hover:bg-secondary/50">
          <Archive aria-hidden className="size-6 shrink-0 text-primary" strokeWidth={1.8} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-[19px] font-semibold">Base fissa</span>
            <span className="text-sm text-muted-foreground">Ciò che in casa c&apos;è sempre</span>
          </span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        <Link href="/impostazioni/stile-ia" className="flex min-h-16 items-center gap-3.5 border-b px-4 py-3.5 hover:bg-secondary/50">
          <PenLine aria-hidden className="size-6 shrink-0 text-primary" strokeWidth={1.8} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-[19px] font-semibold">Stile di cucina e IA</span>
            <span className="text-sm text-muted-foreground">Testo per l&apos;IA, consumo del mese, tetto di spesa</span>
          </span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        <Link href="/impostazioni/difficolta" className="flex min-h-16 items-center gap-3.5 border-b px-4 py-3.5 hover:bg-secondary/50">
          <Gauge aria-hidden className="size-6 shrink-0 text-primary" strokeWidth={1.8} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-[19px] font-semibold">Difficoltà e attrezzi</span>
            <span className="text-sm text-muted-foreground">
              <Suspense fallback="Per le ricette che non li hanno ancora">
                <SenzaDifficolta />
              </Suspense>
            </span>
          </span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        <Link href="/impostazioni/export" className="flex min-h-16 items-center gap-3.5 px-4 py-3.5 hover:bg-secondary/50">
          <Download aria-hidden className="size-6 shrink-0 text-primary" strokeWidth={1.8} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-[19px] font-semibold">Export e ripristino</span>
            <Suspense fallback={<span className="text-sm text-muted-foreground">Copia di sicurezza dell&apos;archivio</span>}>
              <UltimaCopia />
            </Suspense>
          </span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
      </nav>

      <section aria-labelledby="account" className="flex flex-col gap-2">
        <h2 id="account" className="text-xl font-medium">
          Account
        </h2>
        <div className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3.5">
          <span className="flex-1 text-[15px] text-muted-foreground">Accesso con Google</span>
          <Esci />
        </div>
      </section>
    </div>
  );
}

async function Conteggi() {
  await connection();
  await richiediSessione();
  const d = await datiElenco();
  return `${d.famiglie.length} famiglie · ${d.varianti.length} varianti · ${d.sinonimi.length} sinonimi`;
}

/** Data dell'ultima copia, in evidenza quando serve il promemoria [RF-73]. */
async function UltimaCopia() {
  await connection();
  await richiediSessione();
  const adesso = new Date();
  const { ultimoExportIl, ricette } = await statoCopia();
  const vecchia = copiaDaRifare(ultimoExportIl, adesso, ricette);
  return (
    <span className={vecchia ? "text-sm font-semibold text-primary" : "text-sm text-muted-foreground"}>
      {descriviUltimoExport(ultimoExportIl, adesso) ?? "Nessuna copia finora"}
    </span>
  );
}

async function SenzaDifficolta() {
  await connection();
  await richiediSessione();
  const n = (await ricetteSenzaDifficolta()).length;
  return n === 0 ? "Indicati per tutte le ricette" : n === 1 ? "1 ricetta senza difficoltà" : `${n} ricette senza difficoltà`;
}
