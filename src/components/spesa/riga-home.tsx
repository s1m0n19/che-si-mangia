import { ChevronRight, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { richiediSessione } from "@/auth/sessione";
import { contaDaComprare } from "@/data/spesa";

/** Nella home, sotto "Cosa cucino?": la lista della spesa con quante cose restano da comprare. */
export async function RigaSpesa() {
  await connection();
  await richiediSessione();
  return <RigaSpesaVista daComprare={await contaDaComprare()} />;
}

/** Presentazione della riga, separata dalla lettura dei dati. */
export function RigaSpesaVista({ daComprare: n }: { daComprare: number }) {
  return (
    <Link
      href="/spesa"
      className="group flex min-h-16 items-center gap-3.5 rounded-2xl border bg-card px-4 py-3 transition-colors hover:border-primary/40 hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
    >
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
        <ShoppingCart className="size-5" strokeWidth={1.9} />
      </span>
      <span className="flex flex-1 flex-col">
        <span className="text-base font-semibold">Lista della spesa</span>
        <span className="text-[13px] text-muted-foreground">{n === 0 ? "Vuota" : n === 1 ? "1 cosa da comprare" : `${n} cose da comprare`}</span>
      </span>
      {n > 0 && (
        <span aria-hidden className="flex h-7 min-w-7 items-center justify-center rounded-full bg-primary px-2 text-sm font-semibold text-primary-foreground tabular-nums">
          {n}
        </span>
      )}
      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
