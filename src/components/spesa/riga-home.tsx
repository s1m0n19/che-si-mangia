import { ChevronRight, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { richiediSessione } from "@/auth/sessione";
import { contaDaComprare } from "@/data/spesa";

/** Nella home, sotto "Cosa cucino?": la lista della spesa con quante cose restano da comprare. */
export async function RigaSpesa() {
  await connection();
  await richiediSessione();
  const n = await contaDaComprare();
  return (
    <Link href="/spesa" className="-mt-3 flex min-h-14 items-center gap-3.5 rounded-2xl border bg-card px-4 py-3 hover:bg-secondary/50">
      <ShoppingCart aria-hidden className="size-5.5 shrink-0 text-primary" strokeWidth={1.8} />
      <span className="flex-1 text-base font-semibold">Lista della spesa</span>
      <span className="text-sm text-muted-foreground">{n === 0 ? "vuota" : `${n} da comprare`}</span>
      <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
    </Link>
  );
}
