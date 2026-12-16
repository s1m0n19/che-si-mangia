"use client";

import { ChevronLeft, Sun, SunDim } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { salvaStatoCotturaAzione } from "@/app/(app)/ricette/azioni";
import { AvvisoPassaggi, perGruppo, Porzioni, TestoPassaggio } from "@/components/ricette/corpo-ricetta";
import { alternaSpunta, daOmettere, giornoDi, passaggioCorrente } from "@/domain/cucina";
import type { Proprieta4 } from "@/domain/gestione-ingredienti";
import { formattaQuantita } from "@/domain/formato";
import { passaggiPerPersone } from "@/domain/passaggi";
import { righePerPersone } from "@/domain/porzioni";
import type { Restrizione } from "@/domain/ricerca";
import type { Ricetta } from "@/domain/ricetta";
import { NonCeLho, type DatiSostituzioni } from "@/components/sostituzioni/non-ce-lho";
import { aggiungiAllaCoda } from "@/lib/offline";
import { cn } from "@/lib/utils";

type StatoSchermo = "attesa" | "acceso" | "non-supportato";

/**
 * Schermo sempre acceso [RF-44, CA-13]: Screen Wake Lock richiesto all'apertura e di nuovo
 * quando la pagina torna visibile (il browser lo rilascia quando la pagina si nasconde).
 */
function useSchermoAcceso(): StatoSchermo {
  const [stato, setStato] = useState<StatoSchermo>("attesa");
  useEffect(() => {
    let blocco: WakeLockSentinel | null = null;
    let attivo = true;
    async function richiedi() {
      if (!("wakeLock" in navigator)) return setStato("non-supportato");
      try {
        blocco = await navigator.wakeLock.request("screen");
        if (attivo) setStato("acceso");
      } catch {
        if (attivo) setStato("non-supportato");
      }
    }
    const visibile = () => document.visibilityState === "visible" && richiedi();
    void richiedi();
    document.addEventListener("visibilitychange", visibile);
    return () => {
      attivo = false;
      document.removeEventListener("visibilitychange", visibile);
      void blocco?.release().catch(() => {});
    };
  }, []);
  return stato;
}

export interface StatoCucina {
  persone: number;
  ingredientiSpuntati: number[];
  passaggiSpuntati: number[];
}

/** Dove va lo stato: sul server per le ricette dell'archivio, solo su questo dispositivo per le generate [D97]. */
export type Salvataggio = { tipo: "archivio"; id: number } | { tipo: "locale"; chiave: string } | { tipo: "offline"; id: number };

/** Stato di una ricetta dell'archivio cucinata senza rete (fase 10): sul dispositivo finché non arriva al server. */
export const chiaveOffline = (id: number) => `che-si-mangia:cucina-offline:${id}`;

const oggi = () => new Date().toLocaleDateString("sv-SE");

/** Stato salvato su questo dispositivo, solo se è di oggi (come lo stato del giorno sul server). */
export function statoLocale(chiave: string): StatoCucina | null {
  try {
    const x = JSON.parse(localStorage.getItem(chiave) ?? "null") as { giorno: string; stato: StatoCucina } | null;
    return x && x.giorno === oggi() ? x.stato : null;
  } catch {
    return null;
  }
}

type EsitoSalvataggio = "salvato" | "in-coda";

async function salva(s: Salvataggio, stato: StatoCucina): Promise<EsitoSalvataggio> {
  if (s.tipo === "locale") {
    try {
      localStorage.setItem(s.chiave, JSON.stringify({ giorno: oggi(), stato }));
    } catch {}
    return "salvato";
  }
  if (s.tipo === "archivio" && (await salvaStatoCotturaAzione(s.id, stato).catch(() => false))) return "salvato";
  // Senza rete, o se il server non risponde: sul dispositivo e in coda per il server (fase 10).
  try {
    localStorage.setItem(chiaveOffline(s.id), JSON.stringify({ giorno: oggi(), stato }));
  } catch {}
  aggiungiAllaCoda({ tipo: "cucina", recipeId: s.id, giorno: giornoDi(new Date()), ...stato });
  return "in-coda";
}

/**
 * Modalità cucina [SPEC §6.5]: testo grande, spunte, passaggio corrente evidenziato, porzioni
 * con pulsanti grandi, schermo sempre acceso. Per le ricette dell'archivio lo stato si salva sul server
 * (con un breve ritardo) e si ritrova sugli altri dispositivi fino a mezzanotte [RF-45, CA-12];
 * per una ricetta generata e non salvata resta su questo dispositivo [D97].
 */
export function ModalitaCucina({
  salvataggio,
  uscita: indirizzoUscita,
  ricetta: r,
  proprietaRighe,
  iniziale,
  restrizioni,
  sostituzioni,
}: {
  salvataggio: Salvataggio;
  /** Pagina a cui torna "Esci" (senza parametri). */
  uscita: string;
  ricetta: Ricetta;
  proprietaRighe: Proprieta4[];
  iniziale: StatoCucina;
  restrizioni: Restrizione[];
  /** "Non ce l'ho" sugli ingredienti (solo ricette dell'archivio). */
  sostituzioni?: DatiSostituzioni;
}) {
  const [persone, setPersone] = useState(iniziale.persone);
  const [ingredienti, setIngredienti] = useState(iniziale.ingredientiSpuntati);
  const [passaggi, setPassaggi] = useState(iniziale.passaggiSpuntati);
  const [inCoda, setInCoda] = useState(salvataggio.tipo === "offline");
  const schermo = useSchermoAcceso();
  const primo = useRef(true);

  // Salvataggio: subito all'apertura (la ricetta entra in "In corso oggi"), poi dopo un attimo di calma.
  useEffect(() => {
    const ritardo = primo.current ? 0 : 600;
    primo.current = false;
    const t = setTimeout(() => {
      salva(salvataggio, { persone, ingredientiSpuntati: ingredienti, passaggiSpuntati: passaggi })
        .then((esito) => setInCoda(esito === "in-coda"))
        .catch(() => setInCoda(true));
    }, ritardo);
    return () => clearTimeout(t);
  }, [salvataggio, persone, ingredienti, passaggi]);

  const righe = righePerPersone(r.ingredienti, r.porzioni, persone);
  const omettere = daOmettere(r.ingredienti.map((x, i) => ({ facoltativo: x.facoltativo, proprieta: proprietaRighe[i] })), restrizioni);
  const corrente = passaggioCorrente(r.passaggi.length, passaggi);
  const ricalcolata = persone !== r.porzioni;
  const passi = passaggiPerPersone(r.passaggi, r.ingredienti, r.porzioni, persone);
  const uscita = new URLSearchParams({ persone: String(persone) });
  if (restrizioni.length) uscita.set("senza", restrizioni.join(","));

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex flex-col gap-2 border-b bg-card px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 lg:flex-row lg:items-center lg:gap-5 lg:px-8 lg:py-4">
        <div className="flex items-center gap-2 lg:contents">
          <Link href={`${indirizzoUscita}?${uscita}`} className="-ml-1.5 flex min-h-11 items-center gap-1 px-1.5 text-base font-semibold text-primary lg:order-first">
            <ChevronLeft aria-hidden className="size-5" />
            Esci
          </Link>
          <span className="flex-1 lg:hidden" />
          <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground lg:order-3">
            {schermo === "acceso" ? <Sun aria-hidden className="size-4" /> : <SunDim aria-hidden className="size-4" />}
            {schermo === "acceso" ? "Schermo sempre acceso" : schermo === "non-supportato" ? "Questo browser non tiene acceso lo schermo" : ""}
          </span>
        </div>
        <div className="flex items-center gap-3 lg:contents">
          <h1 className="flex-1 text-[26px] leading-tight font-semibold lg:order-2 lg:text-[30px]">{r.titolo}</h1>
          <div className="lg:order-4">
            <Porzioni persone={persone} onCambia={setPersone} />
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-7 px-4 pt-5 pb-8 lg:flex-row lg:gap-0 lg:p-0">
        <section aria-labelledby="cucina-ingredienti" className="flex flex-col gap-1 lg:w-[420px] lg:shrink-0 lg:border-r lg:px-8 lg:py-6">
          <h2 id="cucina-ingredienti" className="mb-1.5 text-[22px] font-medium lg:text-2xl">
            Ingredienti
          </h2>
          {perGruppo(righe).map((g, k) => (
            <div key={k} className="flex flex-col">
              {g.nome && <h3 className="mt-2 font-heading text-lg text-primary italic">{g.nome}</h3>}
              {g.righe.map(({ riga, indice }) => {
                const omessa = omettere.has(indice);
                const spuntato = ingredienti.includes(indice);
                const quantita = (
                  <span className="min-w-24 shrink-0 font-semibold">
                    {formattaQuantita(riga)}
                    {riga.arrotondato && (
                      <sup title="Arrotondato" className="ml-0.5 text-xs font-normal">
                        ≈<span className="sr-only"> arrotondato</span>
                      </sup>
                    )}
                  </span>
                );
                if (omessa)
                  return (
                    <div key={indice} className="flex min-h-13 items-center gap-3.5 text-[19px] text-muted-foreground">
                      <span aria-hidden className="w-6.5 shrink-0" />
                      <span className="line-through">{quantita}</span>
                      <span>
                        <span className="line-through">{riga.ingrediente}</span>
                        <span className="text-[15px] font-semibold text-destructive"> · da omettere</span>
                      </span>
                    </div>
                  );
                return (
                  <div key={indice} className="flex items-center gap-1">
                    <label className={cn("flex min-h-13 flex-1 cursor-pointer items-center gap-3.5 text-[19px] lg:text-xl", spuntato && "text-muted-foreground line-through")}>
                      <input type="checkbox" checked={spuntato} onChange={() => setIngredienti((x) => alternaSpunta(x, indice))} className="size-6.5 shrink-0 accent-primary" />
                      {quantita}
                      <span>
                        {riga.ingrediente}
                        {riga.facoltativo && <em className="text-[15px] text-muted-foreground no-underline"> · facoltativo</em>}
                      </span>
                    </label>
                    {sostituzioni && !spuntato && (
                      <NonCeLho dati={sostituzioni} indice={indice} nome={riga.ingrediente} quantita={formattaQuantita(riga)} persone={persone} restrizioni={restrizioni} />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </section>

        <section aria-labelledby="cucina-passaggi" className="flex min-w-0 flex-1 flex-col gap-2.5 lg:px-10 lg:py-6">
          <h2 id="cucina-passaggi" className="mb-1 text-[22px] font-medium lg:text-2xl">
            Passaggi{" "}
            <span className="font-sans text-[15px] text-muted-foreground">
              · {corrente === null ? "tutti fatti" : `${corrente + 1} di ${r.passaggi.length}`}
            </span>
          </h2>
          {ricalcolata && passi.altreQuantita && <AvvisoPassaggi porzioni={r.porzioni} nessunaRicalcolata={!passi.passaggi.flat().some((p) => p.ricalcolata)} />}
          <ol className="flex flex-col gap-2.5">
            {passi.passaggi.map((p, i) => {
              const fatto = passaggi.includes(i);
              const attuale = i === corrente;
              return (
                <li key={i}>
                  <label
                    aria-current={attuale ? "step" : undefined}
                    className={cn(
                      "flex cursor-pointer items-start gap-3.5 rounded-2xl px-3 py-2.5",
                      fatto && "text-muted-foreground",
                      attuale && "border-2 border-primary bg-card py-3.5",
                    )}
                  >
                    <input type="checkbox" checked={fatto} onChange={() => setPassaggi((x) => alternaSpunta(x, i))} className="mt-1 size-6.5 shrink-0 accent-primary" />
                    <span className={cn("min-w-5 font-heading text-xl", attuale && "font-semibold text-primary")}>{i + 1}</span>
                    <span className={cn("text-[19px] leading-snug whitespace-pre-line lg:text-[21px]", fatto && "line-through", attuale && "text-[21px] lg:text-[23px]")}>
                      <TestoPassaggio pezzi={p} evidenzia={ricalcolata} />
                    </span>
                  </label>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-center text-[13px] text-muted-foreground" aria-live="polite">
            {inCoda
              ? "Senza rete: spunte e persone restano su questo dispositivo e le invio appena torna la rete."
              : salvataggio.tipo === "archivio"
                ? "Spunte e persone si ritrovano anche sugli altri dispositivi fino a mezzanotte."
                : "Ricetta non salvata: spunte e persone restano su questo dispositivo fino a mezzanotte."}
          </p>
        </section>
      </div>
    </div>
  );
}
