"use client";

import { Minus, Pause, Play, Plus, RotateCcw, Timer } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Foglio } from "@/components/foglio";
import {
  aggiorna,
  avvia as avviaTimer,
  DURATA_MASSIMA_MS,
  durateNelTesto,
  etichettaDurata,
  formattaTempo,
  pausa as pausaTimer,
  restante,
  riprendi as riprendiTimer,
  TIMER_SPENTO,
  type StatoTimer,
} from "@/domain/timer";
import { sbloccaAudio, suonaAvviso } from "@/lib/avviso-sonoro";
import { cn } from "@/lib/utils";

/** Il segnale si ripete finché non si tocca "Ok", al massimo per circa mezzo minuto. */
const RIPETIZIONI_AVVISO = 12;

function leggi(chiave: string): StatoTimer {
  try {
    return (JSON.parse(sessionStorage.getItem(chiave) ?? "null") as StatoTimer | null) ?? TIMER_SPENTO;
  } catch {
    return TIMER_SPENTO;
  }
}

/**
 * Timer della modalità cucina: uno solo, locale a questa scheda (sessionStorage, mai nel database).
 * Il tempo rimasto si calcola sempre dall'orologio; l'intervallo serve solo a ridisegnare e si ferma
 * quando il timer non corre o il componente si smonta.
 */
export function useTimerCucina(chiave: string) {
  const [stato, setStato] = useState<StatoTimer>(() => aggiorna(leggi(chiave), Date.now()));
  const [adesso, setAdesso] = useState(() => Date.now());

  useEffect(() => {
    try {
      if (stato.fase === "spento") sessionStorage.removeItem(chiave);
      else sessionStorage.setItem(chiave, JSON.stringify(stato));
    } catch {}
  }, [chiave, stato]);

  // Ridisegno e controllo della scadenza; anche al ritorno in primo piano (gli intervalli lì rallentano).
  useEffect(() => {
    if (stato.fase !== "in-corso") return;
    const controlla = () => {
      const ora = Date.now();
      setAdesso(ora);
      setStato((s) => aggiorna(s, ora));
    };
    const intervallo = setInterval(controlla, 250);
    document.addEventListener("visibilitychange", controlla);
    return () => {
      clearInterval(intervallo);
      document.removeEventListener("visibilitychange", controlla);
    };
  }, [stato.fase]);

  // Avviso allo scadere: suono e vibrazione ripetuti finché non si conferma.
  useEffect(() => {
    if (stato.fase !== "finito") return;
    let volte = 0;
    suonaAvviso();
    const ripeti = setInterval(() => {
      if (++volte >= RIPETIZIONI_AVVISO) return clearInterval(ripeti);
      suonaAvviso();
    }, 2500);
    return () => clearInterval(ripeti);
  }, [stato.fase]);

  const avvia = useCallback((durataMs: number, passaggio: number | null) => {
    sbloccaAudio();
    const ora = Date.now();
    setAdesso(ora);
    setStato((s) => avviaTimer(s, durataMs, passaggio, ora));
  }, []);
  const pausa = useCallback(() => setStato((s) => pausaTimer(s, Date.now())), []);
  const riprendi = useCallback(() => {
    sbloccaAudio();
    const ora = Date.now();
    setAdesso(ora);
    setStato((s) => riprendiTimer(s, ora));
  }, []);
  const azzera = useCallback(() => setStato(TIMER_SPENTO), []);

  return { stato, restanteMs: restante(stato, adesso), avvia, pausa, riprendi, azzera };
}

const SCELTE_RAPIDE = [5, 10, 15, 20, 30].map((m) => m * 60_000);

/** Minuti o secondi con pulsanti grandi; ogni tocco parte dal valore più recente (anche se rapidi). */
function Regolatore({ etichetta, valore, onCambia, passo, massimo }: { etichetta: string; valore: number; onCambia: (f: (n: number) => number) => void; passo: number; massimo: number }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="text-[13px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">{etichetta}</span>
      <div role="group" aria-label={etichetta} className="flex items-center gap-1 rounded-full border-[1.5px] border-input p-1">
        <button type="button" aria-label={`Meno ${etichetta.toLowerCase()}`} disabled={valore <= 0} onClick={() => onCambia((v) => Math.max(0, v - passo))} className="flex size-12 items-center justify-center rounded-full bg-secondary disabled:opacity-40">
          <Minus aria-hidden className="size-5" />
        </button>
        <output aria-live="polite" className="min-w-14 text-center font-heading text-[30px] font-semibold tabular-nums">
          {String(valore).padStart(2, "0")}
        </output>
        <button type="button" aria-label={`Più ${etichetta.toLowerCase()}`} disabled={valore >= massimo} onClick={() => onCambia((v) => Math.min(massimo, v + passo))} className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40">
          <Plus aria-hidden className="size-5" />
        </button>
      </div>
    </div>
  );
}

/**
 * Foglio per impostare il timer dal passaggio corrente: minuti e secondi a passi grandi, i tempi
 * scritti nel passaggio come scelta rapida (mai avviati da soli) e qualche durata comune.
 */
export function FoglioTimer({ numeroPassaggio, testoPassaggio, onAvvia, onChiudi }: { numeroPassaggio: number | null; testoPassaggio: string; onAvvia: (durataMs: number) => void; onChiudi: () => void }) {
  const dalPassaggio = durateNelTesto(testoPassaggio);
  const iniziale = dalPassaggio[0] ?? 5 * 60_000;
  const [minuti, setMinuti] = useState(Math.floor(iniziale / 60_000));
  const [secondi, setSecondi] = useState(Math.round((iniziale % 60_000) / 1000));
  const durata = (minuti * 60 + secondi) * 1000;
  const scegli = (ms: number) => {
    setMinuti(Math.floor(ms / 60_000));
    setSecondi(Math.round((ms % 60_000) / 1000));
  };
  const rapide = [...dalPassaggio, ...SCELTE_RAPIDE.filter((ms) => !dalPassaggio.includes(ms))].slice(0, 6);

  return (
    <Foglio sopra={numeroPassaggio !== null ? `Passaggio ${numeroPassaggio}` : undefined} titolo="Timer" onChiudi={onChiudi}>
      <div className="flex justify-center gap-4">
        <Regolatore etichetta="Minuti" valore={minuti} onCambia={setMinuti} passo={1} massimo={Math.floor(DURATA_MASSIMA_MS / 60_000)} />
        <Regolatore etichetta="Secondi" valore={secondi} onCambia={setSecondi} passo={15} massimo={45} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm text-muted-foreground">{dalPassaggio.length ? "Tempi scritti nel passaggio e altre durate:" : "Durate rapide:"}</span>
        <div className="flex flex-wrap gap-2">
          {rapide.map((ms) => (
            <button
              key={ms}
              type="button"
              aria-pressed={ms === durata}
              onClick={() => scegli(ms)}
              className={cn(
                "min-h-11 rounded-full border-[1.5px] px-4 text-[15px]",
                ms === durata ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input hover:border-primary",
                dalPassaggio.includes(ms) && ms !== durata && "border-primary/60 font-semibold text-primary",
              )}
            >
              {etichettaDurata(ms)}
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-2.5">
        <button type="button" onClick={onChiudi} className="min-h-13 flex-1 rounded-full border-[1.5px] border-input font-semibold">
          Annulla
        </button>
        <button
          type="button"
          disabled={durata < 1000}
          onClick={() => onAvvia(durata)}
          className="flex min-h-13 flex-[1.8] items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-50"
        >
          <Play aria-hidden className="size-5" fill="currentColor" />
          Avvia {formattaTempo(durata)}
        </button>
      </div>
    </Foglio>
  );
}

/** Pulsante sul passaggio corrente per aprire il foglio del timer. */
export function PulsanteTimer({ onApri }: { onApri: () => void }) {
  return (
    <button type="button" onClick={onApri} className="flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-primary px-4 text-[15px] font-semibold text-primary hover:bg-primary/10">
      <Timer aria-hidden className="size-5" />
      Timer
    </button>
  );
}

/**
 * Barra del timer in fondo allo schermo, finché il timer è attivo: tempo rimasto sempre visibile,
 * pausa o ripresa, azzera. Allo scadere diventa un avviso evidente con "Ok".
 */
export function BarraTimer({ timer }: { timer: ReturnType<typeof useTimerCucina> }) {
  const { stato, restanteMs, pausa, riprendi, azzera } = timer;
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (stato.fase === "finito") ok.current?.focus();
  }, [stato.fase]);
  if (stato.fase === "spento") return null;
  const passaggio = stato.passaggio !== null ? `passaggio ${stato.passaggio + 1}` : null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {stato.fase === "finito" ? (
        <div role="alert" className="pointer-events-auto mx-auto flex max-w-lg items-center gap-3 rounded-2xl bg-primary p-2.5 pl-4 text-primary-foreground shadow-lg">
          <Timer aria-hidden className="size-7 shrink-0 animate-pulse" />
          <span className="flex flex-1 flex-col">
            <span className="font-heading text-[22px] leading-tight font-semibold">Tempo scaduto</span>
            <span className="text-sm opacity-90">
              {etichettaDurata(stato.durataMs)}
              {passaggio && ` · ${passaggio}`}
            </span>
          </span>
          <button ref={ok} type="button" onClick={azzera} className="min-h-12 rounded-full bg-primary-foreground px-6 text-base font-semibold text-primary">
            Ok
          </button>
        </div>
      ) : (
        <div className="pointer-events-auto mx-auto flex max-w-lg items-center gap-3 rounded-2xl border bg-card p-2.5 pl-4 shadow-lg">
          <Timer aria-hidden className="size-6 shrink-0 text-primary" />
          <span className="flex flex-1 flex-col">
            <span className="font-heading text-[30px] leading-none font-semibold tabular-nums">
              <span className="sr-only">Tempo rimasto </span>
              {formattaTempo(restanteMs)}
            </span>
            <span className="mt-1 text-[13px] text-muted-foreground">
              {stato.fase === "in-pausa" ? "In pausa" : "Timer"}
              {passaggio && ` · ${passaggio}`}
            </span>
          </span>
          {stato.fase === "in-corso" ? (
            <button type="button" onClick={pausa} aria-label="Pausa" className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Pause aria-hidden className="size-5.5" fill="currentColor" />
            </button>
          ) : (
            <button type="button" onClick={riprendi} aria-label="Riprendi" className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Play aria-hidden className="size-5.5" fill="currentColor" />
            </button>
          )}
          <button type="button" onClick={azzera} aria-label="Azzera il timer" className="flex size-12 items-center justify-center rounded-full border-[1.5px] border-input text-foreground">
            <RotateCcw aria-hidden className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
