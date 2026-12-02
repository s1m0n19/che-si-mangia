"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Sezione Ingredienti: su telefono l'elenco oppure la scheda; da schermo grande (lg)
 * elenco a sinistra e scheda a destra, come nel mockup del tablet.
 */
export function GuscioIngredienti({ elenco, children }: { elenco: ReactNode; children: ReactNode }) {
  const radice = usePathname() === "/impostazioni/ingredienti";
  return (
    <div data-largo className="lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-10">
      <div className={cn(!radice && "hidden lg:block")}>{elenco}</div>
      <div className={cn("min-w-0", radice && "hidden lg:block")}>{children}</div>
    </div>
  );
}
