import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { richiediSessione } from "@/auth/sessione";
import { BaseFissa, type ElementoBase } from "@/components/impostazioni/base-fissa";
import { leggiBaseFissa } from "@/data/base-fissa";
import { datiElenco } from "@/data/gestione-ingredienti";
import { eGenerica, vociRicerca } from "@/domain/gestione-ingredienti";

export const metadata: Metadata = { title: "Base fissa · Che si mangia?" };

export default function BaseFissaPage() {
  return (
    <div className="flex flex-col gap-5">
      <Link href="/impostazioni" className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary">
        <ChevronLeft aria-hidden className="size-5" />
        Impostazioni
      </Link>
      <header className="flex flex-col gap-1.5">
        <h1 className="text-[34px] leading-tight font-semibold">Base fissa</h1>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          Ciò che in casa c&apos;è sempre. «Cosa cucino?» lo considera disponibile senza che tu lo scriva; se una sera manca, lo segni lì.
        </p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" aria-busy="true" />}>
        <Contenuto />
      </Suspense>
    </div>
  );
}

async function Contenuto() {
  await connection();
  await richiediSessione();
  const [d, base] = await Promise.all([datiElenco(), leggiBaseFissa()]);
  const esempiDi: Record<number, ElementoBase> = {};
  for (const v of d.varianti) {
    const generica = eGenerica(v, d.famiglie);
    const esempi = generica ? d.varianti.filter((x) => x.familyId === v.familyId && x.id !== v.id).map((x) => (x.nome.startsWith(`${v.nome} `) ? x.nome.slice(v.nome.length + 1) : x.nome)).slice(0, 3) : [];
    esempiDi[v.id] = { id: v.id, nome: v.nome, generica, esempi };
  }
  return <BaseFissa elementi={base.map((id) => esempiDi[id]).filter(Boolean)} voci={vociRicerca(d)} esempiDi={esempiDi} />;
}
