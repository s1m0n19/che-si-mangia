"use client";

import { ChevronLeft, Sun, SunDim } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { salvaStatoCotturaAzione } from "@/app/(app)/ricette/azioni";
import { AvvisoPassaggi, perGruppo, Porzioni, TestoPassaggio } from "@/components/ricette/corpo-ricetta";
import { alternaSpunta, avanzamento, daOmettere, giornoDi, passaggioCorrente, spunteValide } from "@/domain/cucina";
import type { Proprieta4 } from "@/domain/gestione-ingredienti";
import { formattaQuantita } from "@/domain/formato";
import { passaggiPerPersone } from "@/domain/passaggi";
import { righePerPersone } from "@/domain/porzioni";
import type { Restrizione } from "@/domain/ricerca";
import type { Ricetta } from "@/domain/ricetta";
import { NonCeLho, type DatiSostituzioni } from "@/components/sostituzioni/non-ce-lho";
import { aggiungiAllaCoda } from "@/lib/offline";
import { BarraTimer, FoglioTimer, PulsanteTimer, useTimerCucina } from "./timer-cucina";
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
  // Timer locale alla modalità cucina: non passa dal salvataggio di spunte e persone.
  const timer = useTimerCucina(`che-si-mangia:timer:${salvataggio.tipo === "locale" ? salvataggio.chiave : salvataggio.id}`);
  const [foglioTimer, setFoglioTimer] = useState(false);
  const rifCorrente = useRef<HTMLLIElement>(null);
  const correnteVisto = useRef<number | null | undefined>(undefined);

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

  // Quando il passaggio corrente cambia (o si riprende a metà), lo porta in vista.
  const indiceCorrente = passaggioCorrente(r.passaggi.length, passaggi);
  useEffect(() => {
    const prima = correnteVisto.current;
    correnteVisto.current = indiceCorrente;
    if (indiceCorrente === null || (prima === undefined && indiceCorrente === 0) || prima === indiceCorrente) return;
    rifCorrente.current?.scrollIntoView({ block: "nearest", behavior: prima === undefined ? "auto" : "smooth" });
  }, [indiceCorrente]);

  const righe = righePerPersone(r.ingredienti, r.porzioni, persone);
  const omettere = daOmettere(r.ingredienti.map((x, i) => ({ facoltativo: x.facoltativo, proprieta: proprietaRighe[i] })), restrizioni);
  const corrente = passaggioCorrente(r.passaggi.length, passaggi);
  const stato = avanzamento(r.passaggi.length, passaggi);
  const passaggiFatti = spunteValide(passaggi, r.passaggi.length).length;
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

      <div className={cn("flex flex-1 flex-col gap-7 px-4 pt-5 lg:flex-row lg:gap-0 lg:p-0", timer.stato.fase === "spento" ? "pb-8" : "pb-32 lg:pb-28")}>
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

        <section aria-labelledby="cucina-passaggi" className="flex min-w-0 flex-1 flex-col gap-3 lg:px-10 lg:py-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="cucina-passaggi" className="text-[22px] font-medium lg:text-2xl">
                Passaggi
              </h2>
              <span className="text-[15px] text-muted-foreground">
                {stato.finita ? "Tutti fatti" : `${passaggiFatti} di ${r.passaggi.length} fatti`}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Avanzamento della ricetta"
              aria-valuemin={0}
              aria-valuemax={r.passaggi.length}
              aria-valuenow={passaggiFatti}
              className="h-1.5 overflow-hidden rounded-full bg-secondary"
            >
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${Math.round(stato.quota * 100)}%` }} />
            </div>
          </div>
          {ricalcolata && passi.altreQuantita && <AvvisoPassaggi porzioni={r.porzioni} nessunaRicalcolata={!passi.passaggi.flat().some((p) => p.ricalcolata)} />}
          <ol className="flex flex-col gap-1.5">
            {passi.passaggi.map((p, i) => {
              const fatto = passaggi.includes(i);
              const attuale = i === corrente;
              if (attuale)
                return (
                  <li key={i} ref={rifCorrente} aria-current="step" className="my-1.5 flex scroll-mt-40 scroll-mb-36 flex-col gap-3 rounded-2xl border-2 border-primary bg-card p-4 lg:p-5">
                    <div className="flex items-center gap-3">
                      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-lg font-semibold text-primary-foreground">
                        {i + 1}
                      </span>
                      <span className="flex-1 text-[13px] font-semibold tracking-[0.1em] text-primary uppercase">
                        Passaggio {i + 1} di {r.passaggi.length}
                      </span>
                      {timer.stato.fase === "spento" && <PulsanteTimer onApri={() => setFoglioTimer(true)} />}
                    </div>
                    <p className="text-[22px] leading-[1.5] whitespace-pre-line lg:text-[24px]">
                      <TestoPassaggio pezzi={p} evidenzia={ricalcolata} />
                    </p>
                    <label className="flex min-h-12 cursor-pointer items-center gap-3 border-t border-dashed border-input pt-3 text-base font-semibold">
                      <input type="checkbox" checked={fatto} onChange={() => setPassaggi((x) => alternaSpunta(x, i))} className="size-7 shrink-0 accent-primary" />
                      Segna come fatto
                    </label>
                  </li>
                );
              return (
                <li key={i}>
                  <label className={cn("flex cursor-pointer items-start gap-3.5 rounded-2xl px-3 py-2.5", fatto && "text-muted-foreground")}>
                    <input type="checkbox" checked={fatto} onChange={() => setPassaggi((x) => alternaSpunta(x, i))} className="mt-1 size-6 shrink-0 accent-primary" />
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full font-heading text-[15px] font-semibold",
                        fatto ? "bg-secondary text-muted-foreground" : "border-[1.5px] border-input text-foreground/80",
                      )}
                    >
                      {i + 1}
                    </span>
                    <span className={cn("flex-1 whitespace-pre-line", fatto ? "text-[17px] leading-snug" : "text-[19px] leading-snug lg:text-[20px]")}>
                      {fatto && <span className="sr-only">Fatto: </span>}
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
      {foglioTimer && corrente !== null && (
        <FoglioTimer
          numeroPassaggio={corrente + 1}
          testoPassaggio={r.passaggi[corrente] ?? ""}
          onChiudi={() => setFoglioTimer(false)}
          onAvvia={(durataMs) => {
            timer.avvia(durataMs, corrente);
            setFoglioTimer(false);
          }}
        />
      )}
      <BarraTimer timer={timer} />
    </div>
  );
}
