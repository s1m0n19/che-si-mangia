"use client";

import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { eliminaFamigliaAzione, salvaFamigliaAzione } from "@/app/(app)/impostazioni/ingredienti/azioni";
import { Conferma } from "@/components/conferma";
import { campo, etichetta } from "@/components/revisione/stili";
import {
  eGenerica,
  NOMI_PROPRIETA,
  problemiEliminazioneFamiglia,
  problemiFamiglia,
  variantiCheEreditano,
  type DatiElenco,
  type ModificaFamiglia,
} from "@/domain/gestione-ingredienti";
import { CATEGORIE, PROPRIETA } from "@/domain/ingredienti";
import { cn } from "@/lib/utils";
import { CaselleProprieta } from "./proprieta";

const BASE = "/impostazioni/ingredienti";

/** Pulsanti di salvataggio: su telefono restano visibili appena sopra la barra di navigazione. */
export const BARRA =
  "sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 -mx-5 flex items-center gap-2.5 border-t bg-card px-5 py-3 md:bottom-0 lg:static lg:mx-0 lg:justify-end lg:border-0 lg:bg-transparent lg:px-0";

/** Scheda di una famiglia (nuova se `id` è null): nome, categoria, proprietà, varianti [RF-62, D89]. */
export function SchedaFamiglia({ id, dati, usi }: { id: number | null; dati: DatiElenco; usi: number }) {
  const router = useRouter();
  const attuale = id === null ? undefined : dati.famiglie.find((f) => f.id === id);
  const iniziale: ModificaFamiglia = attuale
    ? { id: attuale.id, nome: attuale.nome, categoria: attuale.categoria, glutine: attuale.glutine, lattosio: attuale.lattosio, carnePesce: attuale.carnePesce, origineAnimale: attuale.origineAnimale }
    : { id: null, nome: "", categoria: CATEGORIE[0], glutine: false, lattosio: false, carnePesce: false, origineAnimale: false };
  const [m, setM] = useState(iniziale);
  const [problemi, setProblemi] = useState<string[]>([]);
  const [chiedi, setChiedi] = useState<"eredita" | "elimina" | null>(null);
  const [salvato, setSalvato] = useState(false);
  const [inCorso, avvia] = useTransition();

  const modificata = JSON.stringify(m) !== JSON.stringify(iniziale);
  const varianti = id === null ? [] : dati.varianti.filter((v) => v.familyId === id).sort((a, b) => Number(eGenerica(b, dati.famiglie)) - Number(eGenerica(a, dati.famiglie)) || a.nome.localeCompare(b.nome, "it"));
  const effetti = attuale ? variantiCheEreditano(attuale.id, attuale, m, dati) : [];
  const blocchiEliminazione = id === null ? [] : problemiEliminazioneFamiglia(id, dati);

  const cambia = (p: Partial<ModificaFamiglia>) => {
    setM((x) => ({ ...x, ...p }));
    setSalvato(false);
  };

  function salva(confermato = false) {
    const p = problemiFamiglia(m, dati);
    if (p.length) return setProblemi(p);
    if (!confermato && effetti.length) return setChiedi("eredita");
    avvia(async () => {
      const esito = await salvaFamigliaAzione(m);
      setChiedi(null);
      if (!esito.ok) return setProblemi(esito.problemi);
      setProblemi([]);
      if (id === null) router.push(`${BASE}/famiglie/${esito.id}`);
      else setSalvato(true);
    });
  }

  return (
    <article className="flex flex-col gap-6">
      <Link href={BASE} className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary lg:hidden">
        <ChevronLeft aria-hidden className="size-5" />
        Ingredienti
      </Link>

      <header className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm text-muted-foreground">{id === null ? "Famiglia nuova" : `Famiglia · ${usi === 0 ? "non usata" : usi === 1 ? "in 1 ricetta" : `in ${usi} ricette`}`}</p>
          <label htmlFor="fam-nome" className="sr-only">
            Nome della famiglia
          </label>
          <input
            id="fam-nome"
            value={m.nome}
            placeholder="es. pomodoro"
            onChange={(e) => cambia({ nome: e.target.value })}
            className="min-h-12 border-0 border-b-[1.5px] border-dashed border-input bg-transparent font-heading text-[30px] font-semibold focus-visible:border-primary focus-visible:outline-none"
          />
        </div>
        <label className="flex flex-col gap-1">
          <span className={etichetta}>Categoria</span>
          <select value={m.categoria} onChange={(e) => cambia({ categoria: e.target.value })} className={cn(campo, "md:w-64")}>
            {CATEGORIE.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </header>

      <fieldset className="flex flex-col">
        <legend className={cn(etichetta, "mb-2")}>
          Proprietà della famiglia <span className="font-normal">· valgono per le varianti che le ereditano</span>
        </legend>
        <CaselleProprieta valori={m} onCambia={(p) => cambia(p)} />
      </fieldset>

      {id !== null && (
        <section aria-labelledby="fam-varianti" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 id="fam-varianti" className="text-[22px] font-medium">
              Varianti
            </h2>
            <Link
              href={`${BASE}/varianti/nuova?famiglia=${id}`}
              className="flex min-h-11 items-center gap-1 rounded-full border-[1.5px] border-dashed border-primary px-3.5 text-[15px] font-semibold text-primary hover:bg-primary/5"
            >
              <Plus aria-hidden className="size-4" />
              Variante
            </Link>
          </div>
          <ul className="flex flex-col gap-1.5">
            {varianti.map((v) => {
              const sinonimi = dati.sinonimi.filter((s) => s.variantId === v.id).map((s) => s.testo);
              const diverse = PROPRIETA.filter((p) => v[p] !== null).map((p) => `${NOMI_PROPRIETA[p]}: ${v[p] ? "sì" : "no"}`);
              return (
                <li key={v.id}>
                  <Link
                    href={`${BASE}/varianti/${v.id}`}
                    className="grid min-h-13 grid-cols-[minmax(0,1fr)_auto_20px] items-center gap-x-3 gap-y-0.5 rounded-lg border bg-card px-3 py-2.5 hover:border-primary md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.5fr)_130px_90px_20px]"
                  >
                    <span className="text-base font-semibold">
                      {v.nome}
                      {eGenerica(v, dati.famiglie) && <span className="ml-1.5 rounded-full bg-secondary px-1.5 py-0.5 text-xs text-muted-foreground">generica</span>}
                    </span>
                    <span className="col-start-1 row-start-2 truncate text-sm text-muted-foreground md:col-start-2 md:row-start-1">{sinonimi.join(", ") || "—"}</span>
                    <span className={cn("hidden text-sm md:block", diverse.length ? "font-semibold text-primary" : "text-muted-foreground")}>
                      {diverse.join(", ") || "come famiglia"}
                    </span>
                    <span className="text-sm text-muted-foreground">{v.usi === 0 ? "non usata" : v.usi === 1 ? "1 ricetta" : `${v.usi} ricette`}</span>
                    <ChevronRight aria-hidden className="row-span-2 size-4.5 text-muted-foreground md:row-span-1" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {problemi.length > 0 && (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-[15px]">
          {problemi.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      )}

      {id !== null && (
        <div className="border-t pt-4">
          {blocchiEliminazione.length ? (
            <p className="text-sm text-muted-foreground">La famiglia non si può eliminare: {blocchiEliminazione[0]}.</p>
          ) : (
            <button type="button" onClick={() => setChiedi("elimina")} className="flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-primary">
              <Trash2 aria-hidden className="size-4.5" />
              Elimina la famiglia
            </button>
          )}
        </div>
      )}

      <div className={BARRA}>
        {salvato && !modificata && <span className="mr-auto hidden text-sm text-muted-foreground lg:inline">Modifiche salvate</span>}
        <button
          type="button"
          disabled={!modificata || inCorso}
          onClick={() => {
            setM(iniziale);
            setProblemi([]);
          }}
          className="min-h-12 flex-1 rounded-full border-[1.5px] border-input px-6 text-base font-semibold disabled:opacity-50 lg:flex-none"
        >
          Annulla
        </button>
        <button
          type="button"
          disabled={!modificata || inCorso}
          onClick={() => salva()}
          className="min-h-12 flex-[1.4] rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground disabled:opacity-50 lg:flex-none"
        >
          {inCorso ? "Salvo…" : salvato && !modificata ? "Salvato" : id === null ? "Crea la famiglia" : "Salva modifiche"}
        </button>
      </div>

      {chiedi === "eredita" && (
        <Conferma
          titolo="Cambiano anche le varianti"
          testo={effetti.map((e) => `${NOMI_PROPRIETA[e.proprieta]}: ${e.varianti.join(", ")}`).join(" · ")}
          conferma={inCorso ? "Salvo…" : "Salva comunque"}
          inCorso={inCorso}
          onConferma={() => salva(true)}
          onChiudi={() => setChiedi(null)}
        />
      )}
      {chiedi === "elimina" && id !== null && (
        <Conferma
          titolo={`Eliminare «${attuale?.nome}»?`}
          testo={`Se ne vanno anche le sue varianti (${varianti.map((v) => v.nome).join(", ")}) e i loro sinonimi.`}
          conferma={inCorso ? "Elimino…" : "Elimina"}
          pericolosa
          inCorso={inCorso}
          onConferma={() =>
            avvia(async () => {
              const esito = await eliminaFamigliaAzione(id);
              if (esito.ok) router.push(BASE);
              else {
                setChiedi(null);
                setProblemi(esito.problemi);
              }
            })
          }
          onChiudi={() => setChiedi(null)}
        />
      )}
    </article>
  );
}
