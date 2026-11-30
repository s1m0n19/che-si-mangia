import { ChevronRight, ClipboardPaste, Link2, PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Aggiungi · Che si mangia?" };

const IN_ARRIVO = [
  { Icona: ClipboardPaste, titolo: "Incolla testo", descrizione: "Da un messaggio, una nota o un libro: la struttura la prepara l'IA" },
  { Icona: Link2, titolo: "Incolla link", descrizione: "Da una pagina web di ricette" },
] as const;

/** Tre ingressi verso la revisione [RF-10, D57]; testo e link arrivano con la fase 5. */
export default function AggiungiPage() {
  return (
    <section className="flex flex-col gap-6">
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

      <ul className="flex flex-col gap-3">
        {IN_ARRIVO.map(({ Icona, titolo, descrizione }) => (
          <li key={titolo} className="flex items-center gap-4 rounded-2xl border border-dashed border-input bg-card px-5 py-4 text-muted-foreground">
            <Icona aria-hidden className="size-7 shrink-0" strokeWidth={1.7} />
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="font-heading text-xl font-semibold text-foreground/70">{titolo}</span>
              <span className="text-[15px]">{descrizione}</span>
            </span>
            <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-[13px] font-semibold">In arrivo</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
