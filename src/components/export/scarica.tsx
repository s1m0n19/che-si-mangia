"use client";

import { Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Scaricamento di un export (route handler con `Content-Disposition: attachment`). Dopo un attimo
 * la pagina si aggiorna, così la data dell'ultima copia e il promemoria riflettono lo scaricamento.
 */
export function Scarica({ href, principale = false, children }: { href: string; principale?: boolean; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <a
      href={href}
      download
      onClick={() => setTimeout(() => router.refresh(), 2500)}
      className={cn(
        "flex items-center justify-center gap-2.5 font-semibold",
        principale ? "min-h-13 rounded-xl bg-primary text-[17px] text-primary-foreground hover:opacity-95" : "min-h-12 rounded-full border-[1.5px] border-primary text-base text-primary hover:bg-accent",
      )}
    >
      {principale && <Download aria-hidden className="size-5" />}
      {children}
    </a>
  );
}
