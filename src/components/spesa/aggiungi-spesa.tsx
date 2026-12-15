"use client";

import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { aggiungiDaRicettaAzione } from "@/app/(app)/spesa/azioni";
import { Foglio } from "@/components/foglio";
import { usePersone } from "@/components/ricette/corpo-ricetta";
import { formattaPersone } from "@/domain/formato";
import { proposteDaRicetta, type RigaPerSpesa, type VoceBase } from "@/domain/spesa";

/**
 * "Aggiungi alla spesa" dalla pagina ricetta (fase 8): righe per le persone scelte, con base fissa e
 * facoltativi già senza spunta; si tolgono a mano le cose che si hanno.
 */
export function AggiungiSpesa({ id, titolo, porzioni, righe, base }: { id: number; titolo: string; porzioni: number; righe: RigaPerSpesa[]; base: VoceBase[] }) {
  const [persone] = usePersone(porzioni);
  const [aperto, setAperto] = useState(false);
  const [scelte, setScelte] = useState<Set<number>>(new Set());
  const [esito, setEsito] = useState<{ ok: boolean; testo: string } | null>(null);
  const [inCorso, avvia] = useTransition();
  const proposte = proposteDaRicetta(righe, base, porzioni, persone);

  function apri() {
    setScelte(new Set(proposte.filter((p) => p.preselezionata).map((p) => p.indice)));
    setEsito(null);
    setAperto(true);
  }

  function alterna(indice: number) {
    setScelte((s) => {
      const n = new Set(s);
      if (n.has(indice)) n.delete(indice);
      else n.add(indice);
      return n;
    });
  }

  function aggiungi() {
    avvia(async () => {
      const r = await aggiungiDaRicettaAzione({ id, persone, indici: [...scelte] }).catch(() => ({ ok: false as const, messaggio: "Non riesco ad aggiungere: controlla la connessione." }));
      if (!r.ok) return setEsito({ ok: false, testo: r.messaggio });
      setAperto(false);
      setEsito({ ok: true, testo: scelte.size === 1 ? "1 ingrediente aggiunto alla lista" : `${scelte.size} ingredienti aggiunti alla lista` });
    });
  }

  return (
    <>
      <button type="button" onClick={apri} className="flex min-h-11 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold text-primary hover:bg-primary/10">
        <ShoppingCart aria-hidden className="size-4.5" />
        Aggiungi alla spesa
      </button>
      {esito?.ok && (
        <p role="status" className="-mt-1 text-center text-sm text-muted-foreground">
          {esito.testo} ·{" "}
          <Link href="/spesa" className="font-semibold text-primary underline-offset-4 hover:underline">
            Apri la lista
          </Link>
        </p>
      )}
      {aperto && (
        <Foglio sopra="Lista della spesa" titolo={`${titolo}, per ${persone}`} descrizione="Togli la spunta a quello che hai già in casa." onChiudi={() => !inCorso && setAperto(false)}>
          <ul className="flex max-h-[50dvh] flex-col overflow-y-auto">
            {proposte.map((p) => (
              <li key={p.indice} className="border-b border-dashed border-input last:border-b-0">
                <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base">
                  <input type="checkbox" checked={scelte.has(p.indice)} onChange={() => alterna(p.indice)} className="size-6 shrink-0 accent-primary" />
                  <span className="w-28 shrink-0 font-semibold">{p.quantita}</span>
                  <span className="flex-1">
                    {p.nome}
                    {p.motivo && <em className="text-[13px] text-muted-foreground"> · {p.motivo === "base fissa" ? "in base fissa" : "facoltativo"}</em>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="text-[13px] text-muted-foreground">
            Dosi per {formattaPersone(persone)}. Base fissa e facoltativi partono senza spunta; le righe «q.b.» non compaiono.
          </p>
          {esito && !esito.ok && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
              {esito.testo}
            </p>
          )}
          <div className="flex gap-2.5">
            <button type="button" disabled={inCorso} onClick={() => setAperto(false)} className="min-h-13 flex-1 rounded-full border-[1.5px] border-input font-semibold disabled:opacity-50">
              Annulla
            </button>
            <button
              type="button"
              disabled={inCorso || scelte.size === 0}
              onClick={aggiungi}
              className="min-h-13 flex-[1.8] rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-60"
            >
              {inCorso ? "Aggiungo…" : scelte.size === 0 ? "Niente da aggiungere" : `Aggiungi ${scelte.size} alla lista`}
            </button>
          </div>
        </Foglio>
      )}
    </>
  );
}
