"use client";

import { Check, Share } from "lucide-react";
import { useState, useTransition } from "react";
import { spuntaVoceAzione, svuotaListaAzione, togliSpuntateAzione } from "@/app/(app)/spesa/azioni";
import { perCategoria, quantitaSpesa, testoLista, testoProvenienze, type VoceLista } from "@/domain/spesa";
import { useModoOffline } from "@/components/offline/contesto";
import { condividiTesto } from "@/lib/condividi";
import { aggiungiAllaCoda, codaSpunte } from "@/lib/offline";
import { cn } from "@/lib/utils";

/** Lista della spesa (fase 8): per categoria, spunte subito visibili, "Togli le spuntate", "Svuota", "Invia". */
export function ListaSpesa({ voci }: { voci: VoceLista[] }) {
  const offline = useModoOffline();
  // Spunte fatte su questo dispositivo: valgono finché il server non manda la lista aggiornata.
  // Nell'app offline partono da quelle ancora in coda (fase 10).
  const [locali, setLocali] = useState<Record<number, boolean>>(() =>
    offline ? Object.fromEntries(codaSpunte().flatMap((s) => (s.tipo === "spesa" ? [[s.id, s.spuntata]] : []))) : {},
  );
  const [inCoda, setInCoda] = useState(false);
  const mostrate = voci.map((v) => (v.id in locali ? { ...v, spuntata: locali[v.id] } : v));
  const [inCorso, avviaPulizia] = useTransition();
  const [confermaSvuota, setConfermaSvuota] = useState(false);
  const [avviso, setAvviso] = useState<string | null>(null);

  const daComprare = mostrate.filter((v) => !v.spuntata).length;
  const spuntate = mostrate.length - daComprare;
  const ricette = [...new Set(mostrate.flatMap((v) => v.provenienze.map((p) => p.titolo)))];

  function mostra(testo: string) {
    setAvviso(testo);
    setTimeout(() => setAvviso(null), 2500);
  }

  async function spunta(v: VoceLista) {
    const spuntata = !v.spuntata;
    setLocali((l) => ({ ...l, [v.id]: spuntata }));
    const esito = offline ? { ok: false } : await spuntaVoceAzione({ id: v.id, spuntata }).catch(() => ({ ok: false }));
    if (!esito.ok) {
      // Al supermercato la rete va e viene: la spunta resta qui e parte appena possibile (fase 10).
      aggiungiAllaCoda({ tipo: "spesa", id: v.id, spuntata });
      setInCoda(true);
    }
  }

  async function invia() {
    const esito = await condividiTesto("Lista della spesa", testoLista(mostrate));
    if (esito === "copiato") mostra("Lista copiata");
    if (esito === "errore") mostra("Non riesco a copiare la lista");
  }

  if (!mostrate.length)
    return (
      <p className="rounded-2xl border bg-card p-4 text-[15px] leading-snug">
        La lista è vuota. Aggiungi gli ingredienti da una ricetta («Aggiungi alla spesa», sotto «Cucina») o da «Cosa cucino?» («In lista» accanto a una ricetta a cui manca qualcosa).
      </p>
    );

  return (
    <div className="flex flex-col gap-2">
      <div className="-mt-3 flex items-center gap-2">
        <p className="flex-1 text-sm text-muted-foreground">
          {daComprare === 0 ? "Tutto preso" : `${daComprare} da comprare`}
          {ricette.length > 0 && ` · per ${ricette.join(", ")}`}
        </p>
        <span className="relative">
          <button type="button" onClick={invia} aria-label="Invia la lista" title="Invia la lista" className="flex size-12 items-center justify-center rounded-full text-primary hover:bg-primary/10">
            <Share aria-hidden className="size-6" strokeWidth={1.9} />
          </button>
          <span role="status" aria-live="polite" className={avviso ? "absolute top-full right-0 z-10 mt-1 rounded-lg bg-foreground px-3 py-1.5 text-sm whitespace-nowrap text-background shadow-md" : "sr-only"}>
            {avviso}
          </span>
        </span>
      </div>

      {perCategoria(mostrate).map((g) => (
        <section key={g.categoria} aria-label={g.categoria} className="flex flex-col">
          <h2 className="mt-3 font-heading text-lg text-primary italic">{g.categoria}</h2>
          <ul>
            {g.voci.map((v) => (
              <li key={v.id} className="border-b border-dashed border-input last:border-b-0">
                <label className={cn("flex min-h-13 cursor-pointer items-center gap-3 py-1.5 text-[17px]", v.spuntata && "text-muted-foreground")}>
                  <input type="checkbox" checked={v.spuntata} onChange={() => spunta(v)} className="size-6 shrink-0 accent-primary" />
                  <span className={cn("w-24 shrink-0 font-semibold", v.spuntata && "line-through")}>{quantitaSpesa(v)}</span>
                  <span className="flex flex-1 flex-col">
                    <span className={cn(v.spuntata && "line-through")}>{v.nome}</span>
                    {v.provenienze.length > 0 && <span className="text-[13px] text-muted-foreground">{testoProvenienze(v.provenienze)}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {inCoda && (
        <p role="status" className="mt-2 text-[13px] text-muted-foreground">
          Senza rete: le spunte restano su questo dispositivo e le invio appena torna la rete.
        </p>
      )}
      {!offline && (
        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            disabled={inCorso || spuntate === 0}
            onClick={() => avviaPulizia(async () => void (await togliSpuntateAzione()))}
            className="flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full border-[1.5px] border-input font-semibold disabled:opacity-50"
          >
            <Check aria-hidden className="size-4.5" />
            Togli le spuntate
          </button>
          <button
            type="button"
            disabled={inCorso}
            onClick={() => {
              if (!confermaSvuota) {
                setConfermaSvuota(true);
                setTimeout(() => setConfermaSvuota(false), 4000);
                return;
              }
              avviaPulizia(async () => void (await svuotaListaAzione()));
            }}
            className={cn(
              "min-h-12 flex-1 rounded-full border-[1.5px] font-semibold disabled:opacity-50",
              confermaSvuota ? "border-destructive bg-destructive text-white" : "border-primary text-primary",
            )}
          >
            {confermaSvuota ? "Tocca per confermare" : "Svuota la lista"}
          </button>
        </div>
      )}
    </div>
  );
}
