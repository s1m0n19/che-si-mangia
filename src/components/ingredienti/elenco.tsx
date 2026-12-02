"use client";

import { ChevronDown, ChevronLeft, ChevronUp, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import type { CategoriaVista } from "@/domain/gestione-ingredienti";
import { suggerisciIngredienti, type VoceIngrediente } from "@/domain/suggerimenti";
import { cn } from "@/lib/utils";

/** Famiglia aperta ora (dalla scheda di una famiglia o di una sua variante). */
function famigliaSelezionata(pathname: string, categorie: CategoriaVista[]): { categoria: string; famiglia: number } | null {
  const m = pathname.match(/\/(famiglie|varianti)\/(\d+)/);
  if (!m) return null;
  const id = Number(m[2]);
  for (const c of categorie)
    for (const f of c.famiglie)
      if ((m[1] === "famiglie" && f.id === id) || (m[1] === "varianti" && f.varianti.some((v) => v.id === id))) return { categoria: c.categoria, famiglia: f.id };
  return null;
}

const usate = (n: number) => (n === 0 ? "non usata" : n === 1 ? "in 1 ricetta" : `in ${n} ricette`);

/** Elenco degli ingredienti per categoria, con ricerca su nomi e sinonimi [RF-62]. */
export function ElencoIngredienti({ categorie, voci }: { categorie: CategoriaVista[]; voci: VoceIngrediente[] }) {
  const pathname = usePathname();
  const [testo, setTesto] = useState("");

  const selezionata = famigliaSelezionata(pathname, categorie);
  // Categorie aperte o chiuse a mano; quella della scheda aperta si apre da sola.
  const [aperte, setAperte] = useState<Set<string>>(new Set());
  const [chiuse, setChiuse] = useState<Set<string>>(new Set());
  const eAperta = (c: string) => !chiuse.has(c) && (aperte.has(c) || selezionata?.categoria === c);
  const risultati = useMemo(() => (testo.trim() ? suggerisciIngredienti(voci, testo, 40) : []), [voci, testo]);

  function apri(c: string) {
    const ora = eAperta(c);
    const togli = (x: Set<string>) => new Set([...x].filter((y) => y !== c));
    const metti = (x: Set<string>) => new Set([...x, c]);
    setAperte((x) => (ora ? togli(x) : metti(x)));
    setChiuse((x) => (ora ? metti(x) : togli(x)));
  }

  return (
    <div className="flex flex-col gap-4">
      <Link href="/impostazioni" className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary">
        <ChevronLeft aria-hidden className="size-5" />
        Impostazioni
      </Link>
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-[34px] leading-tight font-semibold">Ingredienti</h1>
        <Link
          href="/impostazioni/ingredienti/famiglie/nuova"
          className="flex min-h-11 items-center gap-1 rounded-full border-[1.5px] border-primary px-3.5 text-[15px] font-semibold text-primary hover:bg-primary/10"
        >
          <Plus aria-hidden className="size-4" strokeWidth={2.2} />
          Famiglia
        </Link>
      </div>

      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
        <label htmlFor="cerca-ingrediente" className="sr-only">
          Cerca un ingrediente
        </label>
        <input
          id="cerca-ingrediente"
          type="search"
          value={testo}
          placeholder="Cerca per nome o sinonimo"
          onChange={(e) => setTesto(e.target.value)}
          className="min-h-12 w-full rounded-xl border-[1.5px] border-input bg-card pr-3 pl-11 text-base placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:outline-none"
        />
      </div>

      {testo.trim() ? (
        risultati.length === 0 ? (
          <p className="rounded-xl border bg-card p-4 text-[15px]">
            Nessun ingrediente con questo nome. Puoi aggiungerlo in una famiglia o creare una famiglia nuova.
          </p>
        ) : (
          <ul aria-label="Risultati" className="flex flex-col overflow-hidden rounded-xl border bg-card">
            {risultati.map((r, i) => (
              <li key={r.id} className={cn(i < risultati.length - 1 && "border-b border-dashed border-input")}>
                <Link href={`/impostazioni/ingredienti/varianti/${r.id}`} className="flex min-h-14 flex-col justify-center px-4 py-2 hover:bg-secondary/50">
                  <span className="text-[17px] font-semibold">{r.nome}</span>
                  <span className="text-[13px] text-muted-foreground">
                    {r.sinonimo ? `«${r.sinonimo}» · ` : ""}
                    {r.famiglia} · {r.categoria}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : (
        <ul className="flex flex-col gap-2">
          {categorie.map((c) => {
            const aperta = eAperta(c.categoria);
            return (
              <li key={c.categoria} className="overflow-hidden rounded-xl border bg-card">
                <button
                  type="button"
                  aria-expanded={aperta}
                  onClick={() => apri(c.categoria)}
                  className={cn("flex min-h-13 w-full items-center gap-2.5 px-4 text-left", aperta && "border-b")}
                >
                  <span className={cn("flex-1 font-heading text-lg", aperta && "font-semibold")}>{c.categoria}</span>
                  <span className="text-sm text-muted-foreground">{c.famiglie.length}</span>
                  {aperta ? <ChevronUp aria-hidden className="size-4.5 text-muted-foreground" /> : <ChevronDown aria-hidden className="size-4.5 text-muted-foreground" />}
                </button>
                {aperta && (
                  <ul className="px-4">
                    {c.famiglie.map((f, i) => {
                      const altre = f.varianti.filter((v) => !v.generica);
                      const corrente = selezionata?.famiglia === f.id;
                      return (
                        <li key={f.id} className={cn("flex flex-col gap-1.5 py-2 lg:py-0.5", i < c.famiglie.length - 1 && "border-b border-dashed border-input lg:border-0")}>
                          <Link
                            href={`/impostazioni/ingredienti/famiglie/${f.id}`}
                            aria-current={corrente ? "true" : undefined}
                            className={cn(
                              "flex min-h-10 items-center gap-2 rounded-lg lg:-mx-2 lg:px-2",
                              corrente ? "font-semibold text-primary lg:bg-secondary" : "hover:text-primary",
                            )}
                          >
                            <span className="flex-1 text-[17px] font-semibold lg:font-normal">{f.nome}</span>
                            <span className="text-[13px] text-muted-foreground">{usate(f.usi)}</span>
                          </Link>
                          {altre.length > 0 && (
                            <span className="flex flex-wrap gap-1.5 pb-1 lg:hidden">
                              {altre.slice(0, 4).map((v) => (
                                <Link
                                  key={v.id}
                                  href={`/impostazioni/ingredienti/varianti/${v.id}`}
                                  className="flex min-h-8 items-center rounded-full bg-secondary px-2.5 text-sm hover:text-primary"
                                >
                                  {v.nome}
                                </Link>
                              ))}
                              {altre.length > 4 && (
                                <Link
                                  href={`/impostazioni/ingredienti/famiglie/${f.id}`}
                                  aria-label={`Tutte le varianti di ${f.nome}`}
                                  className="flex min-h-8 items-center rounded-full border border-dashed border-input px-2.5 text-sm text-muted-foreground"
                                >
                                  +{altre.length - 4}
                                </Link>
                              )}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
