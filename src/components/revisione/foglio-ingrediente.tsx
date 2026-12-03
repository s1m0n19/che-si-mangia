"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { creaIngredienteAzione } from "@/app/(app)/ricette/azioni";
import { CATEGORIE, type Categoria, type Proprieta } from "@/domain/ingredienti";
import type { PropostaIngrediente } from "@/domain/proposte";
import { famigliaProbabile } from "@/domain/revisione";
import type { FamigliaPerRevisione, VoceIngrediente } from "@/domain/suggerimenti";
import { cn } from "@/lib/utils";
import { campo, casella, etichetta } from "./stili";

const NOMI_PROPRIETA: [Proprieta, string][] = [
  ["glutine", "Contiene glutine"],
  ["lattosio", "Contiene lattosio"],
  ["carnePesce", "È carne o pesce"],
  ["origineAnimale", "Di origine animale"],
];

const NESSUNA: Record<Proprieta, boolean> = { glutine: false, lattosio: false, carnePesce: false, origineAnimale: false };

/**
 * Classificazione di un ingrediente che non è nell'elenco [D23, D34, SPEC §8.3]:
 * famiglia (proposta in base al nome) e proprietà, poi "Aggiungi all'elenco".
 * Va montato solo quando serve (con `key` = nome), così parte sempre pulito.
 */
export function FoglioIngrediente({
  nome: nomeIniziale,
  propostaIA,
  famiglie,
  onChiudi,
  onCreato,
}: {
  nome: string;
  famiglie: FamigliaPerRevisione[];
  onChiudi: () => void;
  onCreato: (voce: VoceIngrediente) => void;
  /** Classificazione proposta dall'IA, come punto di partenza [D95]. */
  propostaIA?: PropostaIngrediente;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const proposta = useMemo(() => famigliaProbabile(nomeIniziale, famiglie), [nomeIniziale, famiglie]);
  const [nome, setNome] = useState(nomeIniziale);
  const fIA = propostaIA?.famiglia;
  const [tipo, setTipo] = useState<"esistente" | "nuova">(fIA ? fIA.tipo : proposta ? "esistente" : "nuova");
  const [famigliaId, setFamigliaId] = useState<number | null>(fIA?.tipo === "esistente" ? fIA.id : (proposta?.id ?? null));
  const [categoria, setCategoria] = useState<Categoria>(fIA?.tipo === "nuova" ? fIA.categoria : "Verdure e ortaggi");
  const [proprieta, setProprieta] = useState<Record<Proprieta, boolean>>(propostaIA?.proprieta ?? proposta?.proprieta ?? NESSUNA);
  const [problemi, setProblemi] = useState<string[]>([]);
  const [inCorso, avvia] = useTransition();

  const famiglia = famiglie.find((f) => f.id === famigliaId) ?? null;
  const perCategoria = useMemo(
    () => CATEGORIE.map((c) => [c, famiglie.filter((f) => f.categoria === c)] as const).filter(([, fs]) => fs.length),
    [famiglie],
  );

  useEffect(() => {
    dialogo.current?.showModal();
  }, []);

  function scegliFamiglia(id: number) {
    setFamigliaId(id);
    const f = famiglie.find((x) => x.id === id);
    if (f) setProprieta(f.proprieta);
  }

  function cambiaProprieta(p: Proprieta, valore: boolean) {
    setProprieta((x) => {
      const nuove = { ...x, [p]: valore };
      // Lattosio e carne/pesce implicano l'origine animale.
      if ((p === "lattosio" || p === "carnePesce") && valore) nuove.origineAnimale = true;
      if (p === "origineAnimale" && !valore) Object.assign(nuove, { lattosio: false, carnePesce: false });
      return nuove;
    });
  }

  function aggiungi() {
    if (tipo === "esistente" && famigliaId === null) {
      setProblemi(["scegli la famiglia"]);
      return;
    }
    avvia(async () => {
      const esito = await creaIngredienteAzione({
        nome,
        famiglia: tipo === "esistente" ? { tipo, id: famigliaId } : { tipo, categoria },
        ...proprieta,
      });
      if (esito.ok) {
        onCreato(esito.voce);
        dialogo.current?.close();
      } else setProblemi(esito.problemi);
    });
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="foglio-titolo"
      onClose={onChiudi}
      className={cn(
        "m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-3xl bg-card p-0 text-foreground shadow-2xl backdrop:bg-foreground/45",
        "md:m-auto md:max-w-lg md:rounded-3xl",
      )}
    >
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          aggiungi();
        }}
        className="flex flex-col gap-4 px-5 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:p-6"
      >
        <span aria-hidden className="h-1.5 w-10 self-center rounded-full bg-input md:hidden" />
        <header className="flex flex-col gap-1">
          <p className="text-[13px] tracking-[0.12em] text-muted-foreground uppercase">Ingrediente nuovo</p>
          <label htmlFor="foglio-nome" className="sr-only">
            Nome dell&apos;ingrediente
          </label>
          <input
            id="foglio-nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="font-heading min-h-11 rounded-lg border-0 border-b-[1.5px] border-dashed border-input bg-transparent text-[26px] font-semibold focus-visible:border-primary focus-visible:outline-none"
          />
          <h2 id="foglio-titolo" className="sr-only">
            Ingrediente nuovo: {nome}
          </h2>
        </header>

        <fieldset className="flex flex-col gap-2">
          <legend className={cn(etichetta, "mb-2")}>È un tipo di…</legend>
          <label
            className={cn(
              "flex flex-col gap-2 rounded-xl border-[1.5px] p-3",
              tipo === "esistente" ? "border-2 border-primary bg-background" : "border-input",
            )}
          >
            <span className="flex items-center gap-3">
              <input type="radio" name="tipo-famiglia" checked={tipo === "esistente"} onChange={() => setTipo("esistente")} className={casella} />
              <span className="text-[17px] font-semibold">Una famiglia che c&apos;è già</span>
            </span>
            <select
              aria-label="Famiglia"
              value={famigliaId ?? ""}
              onChange={(e) => {
                setTipo("esistente");
                scegliFamiglia(Number(e.target.value));
              }}
              className={campo}
            >
              <option value="" disabled>
                Scegli la famiglia…
              </option>
              {perCategoria.map(([c, fs]) => (
                <optgroup key={c} label={c}>
                  {fs.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nome}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {famiglia && tipo === "esistente" && <span className="text-[13px] text-muted-foreground">{famiglia.categoria}</span>}
          </label>
          <label
            className={cn(
              "flex flex-col gap-2 rounded-xl border-[1.5px] p-3",
              tipo === "nuova" ? "border-2 border-primary bg-background" : "border-input",
            )}
          >
            <span className="flex items-center gap-3">
              <input
                type="radio"
                name="tipo-famiglia"
                checked={tipo === "nuova"}
                onChange={() => {
                  setTipo("nuova");
                  setProprieta(NESSUNA);
                }}
                className={casella}
              />
              <span className="text-[17px]">È una famiglia nuova</span>
            </span>
            {tipo === "nuova" && (
              <select aria-label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value as Categoria)} className={campo}>
                {CATEGORIE.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            )}
          </label>
        </fieldset>

        <fieldset className="flex flex-col">
          <legend className={cn(etichetta, "mb-1")}>
            Proprietà
            {tipo === "esistente" && famiglia && <span className="font-normal"> · prese da «{famiglia.nome}», controlla</span>}
          </legend>
          {NOMI_PROPRIETA.map(([p, testo], i) => (
            <label key={p} className={cn("flex min-h-12 items-center gap-3 text-base", i < 3 && "border-b border-dashed border-input")}>
              <span className="flex-1">{testo}</span>
              <input type="checkbox" checked={proprieta[p]} onChange={(e) => cambiaProprieta(p, e.target.checked)} className="size-5.5 accent-primary" />
            </label>
          ))}
        </fieldset>

        <p className="text-sm text-muted-foreground">
          Servono per i filtri «senza glutine», «vegetariano» e gli altri. Nel dubbio scegli la più prudente.
        </p>

        {problemi.length > 0 && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {problemi.join(" · ")}
          </p>
        )}

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className="min-h-13 flex-1 rounded-full border-[1.5px] border-input text-base font-semibold"
          >
            Annulla
          </button>
          <button
            type="submit"
            disabled={inCorso}
            className="min-h-13 flex-[1.4] rounded-full bg-primary text-base font-semibold text-primary-foreground disabled:opacity-60"
          >
            {inCorso ? "Aggiungo…" : "Aggiungi all'elenco"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
