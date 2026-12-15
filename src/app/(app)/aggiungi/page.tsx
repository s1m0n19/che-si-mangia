import { Camera, ChevronRight, ClipboardPaste, Link2, PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { statoTettoDelMese } from "@/ai";
import { richiediSessione } from "@/auth/sessione";
import { formattaEuro } from "@/domain/tetto";

export const metadata: Metadata = { title: "Aggiungi · Che si mangia?" };

/** Tre ingressi verso la revisione [RF-10, D57]; testo e link usano l'IA, entro il tetto di spesa [D93]. */
export default function AggiungiPage() {
  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-col gap-1.5">
        <p className="text-[13px] tracking-[0.14em] text-muted-foreground uppercase">Che si mangia?</p>
        <h1 className="text-4xl leading-tight font-semibold">Aggiungi</h1>
      </header>

      <Link
        href="/aggiungi/manuale"
        className="flex items-center gap-4 rounded-2xl bg-primary px-5 py-5 text-primary-foreground shadow-md transition-opacity hover:opacity-95"
      >
        <PenLine aria-hidden className="size-8 shrink-0" strokeWidth={1.7} />
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="font-heading text-2xl font-semibold">Compila a mano</span>
          <span className="text-[15px]">Scrivi tu titolo, ingredienti e passaggi</span>
        </span>
        <ChevronRight aria-hidden className="size-5.5 shrink-0" strokeWidth={2} />
      </Link>

      <Suspense fallback={<div className="h-44 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
        <IngressiIA />
      </Suspense>
    </section>
  );
}

const carta = "flex items-center gap-4 rounded-2xl border bg-card px-5 py-4";

async function IngressiIA() {
  await connection();
  await richiediSessione();
  const tetto = await statoTettoDelMese();
  const bloccato = tetto.livello === "bloccato";

  return (
    <div className="flex flex-col gap-3">
      {bloccato ? (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm leading-snug text-muted-foreground">
          <strong className="text-foreground">Tetto di spesa IA raggiunto</strong> ({formattaEuro(tetto.spesaEur)} questo mese). Testo, link e foto tornano disponibili {tetto.riapre}; intanto puoi
          compilare a mano.
        </p>
      ) : (
        tetto.livello === "avviso" && (
          <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm text-foreground">
            Hai usato {formattaEuro(tetto.spesaEur)} dei {formattaEuro(tetto.tettoEur)} di spesa IA di questo mese.
          </p>
        )
      )}

      {bloccato ? (
        <div aria-disabled="true" className={`${carta} border-dashed border-input text-muted-foreground`}>
          <ClipboardPaste aria-hidden className="size-7 shrink-0" strokeWidth={1.7} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-xl font-semibold text-foreground/70">Incolla testo</span>
            <span className="text-[15px]">Non disponibile fino {tetto.riapre.replace(/^il /, "al ")}</span>
          </span>
        </div>
      ) : (
        <Link href="/aggiungi/testo" className={`${carta} hover:border-primary`}>
          <ClipboardPaste aria-hidden className="size-7 shrink-0 text-primary" strokeWidth={1.7} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-xl font-semibold">Incolla testo</span>
            <span className="text-[15px] text-muted-foreground">Da un messaggio, una nota o un libro: la struttura la prepara l&apos;IA</span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}

      {bloccato ? (
        <div aria-disabled="true" className={`${carta} border-dashed border-input text-muted-foreground`}>
          <Camera aria-hidden className="size-7 shrink-0" strokeWidth={1.7} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-xl font-semibold text-foreground/70">Da foto o screenshot</span>
            <span className="text-[15px]">Non disponibile fino {tetto.riapre.replace(/^il /, "al ")}</span>
          </span>
        </div>
      ) : (
        <Link href="/aggiungi/foto" className={`${carta} hover:border-primary`}>
          <Camera aria-hidden className="size-7 shrink-0 text-primary" strokeWidth={1.7} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-xl font-semibold">Da foto o screenshot</span>
            <span className="text-[15px] text-muted-foreground">Pagine di libri, schede scritte a mano, screenshot di post e reel</span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}

      {bloccato ? (
        <div aria-disabled="true" className={`${carta} border-dashed border-input text-muted-foreground`}>
          <Link2 aria-hidden className="size-7 shrink-0" strokeWidth={1.7} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-xl font-semibold text-foreground/70">Incolla link</span>
            <span className="text-[15px]">Non disponibile fino {tetto.riapre.replace(/^il /, "al ")}</span>
          </span>
        </div>
      ) : (
        <Link href="/aggiungi/link" className={`${carta} hover:border-primary`}>
          <Link2 aria-hidden className="size-7 shrink-0 text-primary" strokeWidth={1.7} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-heading text-xl font-semibold">Incolla link</span>
            <span className="text-[15px] text-muted-foreground">Da una pagina web di ricette (per i social: la didascalia)</span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}
    </div>
  );
}
