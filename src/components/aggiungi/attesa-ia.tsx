"use client";

import { Check, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Attesa mentre l'IA struttura la ricetta (20–60 secondi, come nella prova della fase 0b). */
export function AttesaIA({
  tappe,
  annulla = { href: "/aggiungi/manuale", testo: "Annulla e compila a mano" },
}: {
  tappe: [string, string, string];
  /** Uscita durante l'attesa; null per non mostrarla. */
  annulla?: { href: string; testo: string } | null;
}) {
  const [tappa, setTappa] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => setTappa(2), 1500);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex flex-1 flex-col items-center gap-7 px-7 pt-12 pb-6 text-center">
      <div aria-hidden className="flex size-21 items-center justify-center rounded-full bg-secondary text-primary">
        <Sparkles className="size-10 animate-pulse" strokeWidth={1.6} />
      </div>
      <div role="status" className="flex flex-col gap-1.5">
        <h2 className="text-[26px] font-semibold">Sto preparando la ricetta…</h2>
        <p className="text-[15px] text-muted-foreground">Di solito ci vogliono 20–40 secondi.</p>
      </div>
      <ol className="flex w-full max-w-sm flex-col gap-3 text-left">
        {tappe.map((t, i) => {
          const fatta = i < tappa;
          const attiva = i === tappa;
          return (
            <li key={t} className={cn("flex items-center gap-3 text-base", fatta && "text-muted-foreground", attiva && "font-semibold", !fatta && !attiva && "text-muted-foreground/70")}>
              {fatta ? (
                <Check aria-hidden className="size-5.5 text-[color-mix(in_oklch,var(--primary),green_55%)]" strokeWidth={2.6} />
              ) : (
                <span aria-hidden className={cn("size-5.5 shrink-0 rounded-full border-2 border-input", attiva && "animate-spin border-[3px] border-t-primary")} />
              )}
              {t}
            </li>
          );
        })}
      </ol>
      <span className="flex-1" />
      {annulla && (
        <Link href={annulla.href} className="flex min-h-11 items-center text-[15px] font-semibold text-primary">
          {annulla.testo}
        </Link>
      )}
    </div>
  );
}
