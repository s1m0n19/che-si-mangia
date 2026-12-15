"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CookingPot, Plus, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const sezioni = [
  { href: "/", etichetta: "Cucino", Icona: CookingPot },
  { href: "/ricette", etichetta: "Ricette", Icona: BookOpen },
  { href: "/aggiungi", etichetta: "Aggiungi", Icona: Plus },
  { href: "/impostazioni", etichetta: "Impostazioni", Icona: Settings },
] as const;

function attiva(pathname: string, href: string) {
  // "Cosa cucino?" e "Idee recenti" appartengono alla sezione della home.
  return href === "/" ? pathname === "/" || pathname.startsWith("/cosa-cucino") || pathname.startsWith("/idee") || pathname.startsWith("/spesa") : pathname.startsWith(href);
}

/**
 * Navigazione principale a 4 sezioni: barra in basso su telefono,
 * colonna laterale da tablet in su.
 */
export function Navigazione() {
  return <NavigazioneBase pathname={usePathname()} />;
}

/** La stessa navigazione senza sezione evidenziata: segnaposto finché l'indirizzo non è noto. */
export function NavigazioneBase({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Sezioni"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t bg-sidebar pb-[env(safe-area-inset-bottom)]",
        "md:sticky md:top-0 md:h-dvh md:w-56 md:shrink-0 md:border-t-0 md:border-r md:pb-0",
      )}
    >
      <p className="hidden px-6 pt-8 pb-6 font-heading text-xl font-semibold text-foreground md:block">
        Che si mangia?
      </p>
      <ul className="grid grid-cols-4 px-2 pt-2 pb-3 md:flex md:flex-col md:gap-1 md:px-3 md:py-0">
        {sezioni.map(({ href, etichetta, Icona }) => {
          const corrente = pathname !== null && attiva(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={corrente ? "page" : undefined}
                className={cn(
                  "flex min-h-13 flex-col items-center justify-center gap-1 rounded-xl text-xs text-sidebar-foreground transition-colors",
                  "md:min-h-12 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-base",
                  "hover:text-foreground md:hover:bg-sidebar-accent",
                  corrente && "font-semibold text-sidebar-primary hover:text-sidebar-primary md:bg-sidebar-accent",
                )}
              >
                <Icona aria-hidden className="size-6 md:size-5" strokeWidth={1.8} />
                {etichetta}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
