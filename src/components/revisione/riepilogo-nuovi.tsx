"use client";

import { useState, useTransition } from "react";
import { creaIngredienteAzione } from "@/app/(app)/ricette/azioni";
import { PROPRIETA } from "@/domain/ingredienti";
import type { PropostaIngrediente } from "@/domain/proposte";
import type { VoceIngrediente } from "@/domain/suggerimenti";

const NOMI: Record<(typeof PROPRIETA)[number], string> = {
  glutine: "glutine",
  lattosio: "lattosio",
  carnePesce: "carne o pesce",
  origineAnimale: "origine animale",
};

/**
 * Riepilogo degli ingredienti nuovi proposti dall'IA [D95]: si confermano tutti insieme,
 * oppure uno alla volta con "Cambia" (foglio "Ingrediente nuovo" già compilato).
 */
export function RiepilogoNuovi({
  proposte,
  onCambia,
  onCreati,
}: {
  proposte: PropostaIngrediente[];
  onCambia: (p: PropostaIngrediente) => void;
  onCreati: (voci: VoceIngrediente[]) => void;
}) {
  const [problemi, setProblemi] = useState<string[]>([]);
  const [inCorso, avvia] = useTransition();

  function confermaTutti() {
    avvia(async () => {
      const create: VoceIngrediente[] = [];
      const errori: string[] = [];
      for (const p of proposte) {
        const esito = await creaIngredienteAzione({
          nome: p.nome,
          famiglia: p.famiglia.tipo === "esistente" ? { tipo: "esistente", id: p.famiglia.id } : { tipo: "nuova", categoria: p.famiglia.categoria },
          ...p.proprieta,
        });
        if (esito.ok) create.push(esito.voce);
        else errori.push(`${p.nome}: ${esito.problemi.join(", ")}`);
      }
      if (create.length) onCreati(create);
      setProblemi(errori);
    });
  }

  return (
    <section aria-labelledby="riepilogo-nuovi" className="flex flex-col gap-3 rounded-2xl border-2 border-primary bg-card p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex flex-1 flex-col gap-0.5">
          <h2 id="riepilogo-nuovi" className="text-[19px] font-semibold">
            Ingredienti nuovi ({proposte.length})
          </h2>
          <p className="text-sm text-muted-foreground">Non sono nel tuo elenco: ecco come li classificherei.</p>
        </div>
        <button
          type="button"
          disabled={inCorso}
          onClick={confermaTutti}
          className="hidden min-h-12 shrink-0 rounded-full bg-primary px-5 text-base font-semibold text-primary-foreground disabled:opacity-60 md:block"
        >
          {inCorso ? "Aggiungo…" : proposte.length === 1 ? "Conferma" : `Conferma tutti e ${proposte.length}`}
        </button>
      </div>
      <ul className="grid gap-2.5 md:grid-cols-2">
        {proposte.map((p) => {
          const presenti = PROPRIETA.filter((k) => p.proprieta[k]);
          return (
            <li key={p.nome} className="flex items-start gap-2 rounded-xl border bg-background px-3 py-2.5">
              <div className="flex flex-1 flex-col gap-1">
                <span className="text-[17px] font-semibold">{p.nome}</span>
                <span className="text-sm text-muted-foreground">
                  {p.famiglia.tipo === "esistente" ? (
                    <>
                      Tipo di <strong className="text-foreground">{p.famiglia.nome}</strong> · {p.famiglia.categoria}
                    </>
                  ) : (
                    <>Famiglia nuova · {p.famiglia.categoria}</>
                  )}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {presenti.length ? (
                    presenti.map((k) => (
                      <span key={k} className="rounded-full bg-secondary px-2 py-0.5 text-[13px]">
                        {NOMI[k]}
                      </span>
                    ))
                  ) : (
                    <span className="text-[13px] text-muted-foreground">senza glutine, lattosio né origine animale</span>
                  )}
                </span>
              </div>
              <button type="button" onClick={() => onCambia(p)} className="min-h-10 shrink-0 px-2 text-[15px] font-semibold text-primary">
                Cambia
              </button>
            </li>
          );
        })}
      </ul>
      {problemi.length > 0 && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {problemi.join(" · ")}
        </p>
      )}
      <button
        type="button"
        disabled={inCorso}
        onClick={confermaTutti}
        className="min-h-12 rounded-full bg-primary text-base font-semibold text-primary-foreground disabled:opacity-60 md:hidden"
      >
        {inCorso ? "Aggiungo…" : proposte.length === 1 ? "Conferma" : `Conferma tutti e ${proposte.length}`}
      </button>
    </section>
  );
}
