"use client";

import { Check, LoaderCircle, Mic, MicOff, Sparkles } from "lucide-react";
import { useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { riconosciIngredientiAzione } from "@/app/(app)/cosa-cucino/azioni";
import type { TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { Foglio } from "@/components/foglio";
import { useModoOffline } from "@/components/offline/contesto";
import type { VoceIngrediente } from "@/domain/suggerimenti";
import { indiceTestoLibero, riconosciTestoLibero, type Riconosciuto } from "@/domain/testo-libero";
import { cn } from "@/lib/utils";

/** Riconoscimento vocale del browser (Chrome, Safari): tipi minimi, non sono nella libreria DOM. */
interface Riconoscitore {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}
type CostruttoreRiconoscitore = new () => Riconoscitore;

const costruttore = (): CostruttoreRiconoscitore | null => {
  const w = window as unknown as { SpeechRecognition?: CostruttoreRiconoscitore; webkitSpeechRecognition?: CostruttoreRiconoscitore };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
const nessunAbbonamento = () => () => {};

/**
 * "Scrivi o detta" in "Cosa cucino?" (Evoluzione, D7): una frase libera ("ho due zucchine, uova e un po'
 * di ricotta") diventa una lista di ingredienti. Prima il riconoscimento sul dispositivo, mentre scrivi;
 * ciò che resta si può chiedere all'IA. Niente si aggiunge senza conferma.
 */
export function TestoLibero({ voci, gia, onAggiungi, tetto }: { voci: VoceIngrediente[]; gia: number[]; onAggiungi: (ids: number[]) => void; tetto: TettoVisibile }) {
  const [aperto, setAperto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAperto(true)}
        aria-label="Scrivi o detta cosa hai"
        title="Scrivi o detta cosa hai"
        className="flex size-10 shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary/10"
      >
        <Mic aria-hidden className="size-5" />
      </button>
      {aperto && <FoglioTestoLibero voci={voci} gia={gia} tetto={tetto} onChiudi={() => setAperto(false)} onAggiungi={(ids) => (onAggiungi(ids), setAperto(false))} />}
    </>
  );
}

function FoglioTestoLibero({ voci, gia, tetto, onChiudi, onAggiungi }: { voci: VoceIngrediente[]; gia: number[]; tetto: TettoVisibile; onChiudi: () => void; onAggiungi: (ids: number[]) => void }) {
  const offline = useModoOffline();
  const indice = useMemo(() => indiceTestoLibero(voci), [voci]);
  const conVoce = useSyncExternalStore(nessunAbbonamento, () => costruttore() !== null, () => false);
  const [testo, setTesto] = useState("");
  const [ascolto, setAscolto] = useState(false);
  const riconoscitore = useRef<Riconoscitore | null>(null);
  const [esclusi, setEsclusi] = useState<Set<number>>(new Set());
  const [dallIA, setDallIA] = useState<{ trovati: Riconosciuto[]; nonTrovati: string[]; chiesti: string[] }>({ trovati: [], nonTrovati: [], chiesti: [] });
  const [errore, setErrore] = useState<string | null>(null);
  const [inAttesa, avvia] = useTransition();

  const locale = riconosciTestoLibero(testo, indice);
  const trovati = [...locale.trovati, ...dallIA.trovati.filter((t) => !locale.trovati.some((x) => x.id === t.id))];
  // Pezzi ancora da chiedere: quelli del testo attuale che l'IA non ha già visto.
  const daChiedere = locale.resti.filter((r) => !dallIA.chiesti.includes(r));
  const nonTrovati = locale.resti.filter((r) => dallIA.nonTrovati.includes(r));
  const scelti = trovati.filter((t) => !esclusi.has(t.id) && !gia.includes(t.id));
  const puoChiedere = !offline && tetto.livello !== "bloccato" && daChiedere.length > 0;

  function detta() {
    if (ascolto) return riconoscitore.current?.stop();
    const C = costruttore();
    if (!C) return;
    const r = new C();
    r.lang = "it-IT";
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (e) => {
      const frase = Array.from({ length: e.results.length - e.resultIndex }, (_, i) => e.results[e.resultIndex + i])
        .filter((x) => x.isFinal)
        .map((x) => x[0].transcript)
        .join(" ");
      if (frase) setTesto((t) => (t.trim() ? `${t.trim()}, ${frase}` : frase));
    };
    r.onend = () => setAscolto(false);
    r.onerror = () => setAscolto(false);
    riconoscitore.current = r;
    setAscolto(true);
    r.start();
  }

  function chiedi() {
    const testi = daChiedere.slice(0, 10);
    setErrore(null);
    avvia(async () => {
      const r = await riconosciIngredientiAzione({ testi }).catch(() => ({ ok: false as const, messaggio: "Connessione interrotta: scegli a mano gli ingredienti che restano." }));
      if (!r.ok) return setErrore(r.messaggio);
      setDallIA((d) => ({
        chiesti: [...d.chiesti, ...testi],
        trovati: [...d.trovati, ...r.voci.flatMap((v) => (v.id !== null && v.nome ? [{ id: v.id, nome: v.nome, testo: v.testo }] : []))],
        nonTrovati: [...d.nonTrovati, ...r.voci.filter((v) => v.id === null).map((v) => v.testo)],
      }));
    });
  }

  return (
    <Foglio titolo="Cosa hai?" descrizione="Scrivi o detta come viene: «ho due zucchine, uova e un po' di ricotta»." onChiudi={onChiudi}>
      <div className="flex items-start gap-2">
        <textarea
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          rows={3}
          placeholder="zucchine, uova, un po' di ricotta…"
          aria-label="Ingredienti che hai, scritti a parole"
          className="min-h-24 flex-1 resize-none rounded-xl border-[1.5px] border-input bg-background p-3 text-base leading-snug focus-visible:border-primary focus-visible:outline-none"
        />
        {conVoce && (
          <button
            type="button"
            onClick={detta}
            aria-pressed={ascolto}
            aria-label={ascolto ? "Smetti di ascoltare" : "Detta"}
            className={cn("flex size-12 shrink-0 items-center justify-center rounded-full", ascolto ? "animate-pulse bg-primary text-primary-foreground" : "border-[1.5px] border-input text-primary")}
          >
            {ascolto ? <MicOff aria-hidden className="size-5.5" /> : <Mic aria-hidden className="size-5.5" />}
          </button>
        )}
      </div>
      {ascolto && <p className="-mt-2 text-sm text-primary">Ti ascolto…</p>}

      {trovati.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Ingredienti riconosciuti">
          {trovati.map((t) => {
            const giaPresente = gia.includes(t.id);
            const scelto = !esclusi.has(t.id) && !giaPresente;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  disabled={giaPresente}
                  aria-pressed={scelto}
                  onClick={() => setEsclusi((s) => (s.has(t.id) ? new Set([...s].filter((x) => x !== t.id)) : new Set([...s, t.id])))}
                  className={cn(
                    "flex min-h-10 items-center gap-1.5 rounded-full border-[1.5px] px-3 text-[15px]",
                    scelto ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input text-muted-foreground",
                  )}
                >
                  {scelto && <Check aria-hidden className="size-4" strokeWidth={2.6} />}
                  {t.nome}
                  {giaPresente && <span className="text-xs"> · già c&apos;è</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {daChiedere.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Non riconosciuti: <strong className="text-foreground">{daChiedere.join(", ")}</strong>
        </p>
      )}
      {nonTrovati.length > 0 && <p className="text-sm text-muted-foreground">Non sono nell&apos;elenco: {nonTrovati.join(", ")}. Se servono, cercali a mano o aggiungili da Impostazioni.</p>}
      {errore && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
          {errore}
        </p>
      )}
      {puoChiedere && (
        <button
          type="button"
          disabled={inAttesa}
          onClick={chiedi}
          className="flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-primary font-semibold text-primary disabled:opacity-60"
        >
          {inAttesa ? <LoaderCircle aria-hidden className="size-4.5 animate-spin" /> : <Sparkles aria-hidden className="size-4.5" />}
          {inAttesa ? "Chiedo all'IA…" : "Riconosci gli altri con l'IA"}
        </button>
      )}
      {puoChiedere && <p className="-mt-2 text-center text-[13px] text-muted-foreground">Meno di un centesimo.</p>}

      <div className="flex gap-2.5">
        <button type="button" onClick={onChiudi} className="min-h-13 flex-1 rounded-full border-[1.5px] border-input font-semibold">
          Annulla
        </button>
        <button
          type="button"
          disabled={scelti.length === 0}
          onClick={() => onAggiungi(scelti.map((t) => t.id))}
          className="min-h-13 flex-[1.8] rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-50"
        >
          {scelti.length === 0 ? "Niente da aggiungere" : `Aggiungi ${scelti.length === 1 ? "1 ingrediente" : `${scelti.length} ingredienti`}`}
        </button>
      </div>
    </Foglio>
  );
}
