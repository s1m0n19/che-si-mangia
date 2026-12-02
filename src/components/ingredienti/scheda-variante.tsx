"use client";

import { ArrowRight, ChevronLeft, GitMerge, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  eliminaVarianteAzione,
  salvaVarianteAzione,
  spostaVarianteAzione,
  unisciVariantiAzione,
} from "@/app/(app)/impostazioni/ingredienti/azioni";
import { Conferma } from "@/components/conferma";
import { campo, etichetta } from "@/components/revisione/stili";
import {
  eGenerica,
  NOMI_PROPRIETA,
  problemiEliminazioneVariante,
  problemiVariante,
  proprietaEffettive,
  spostamento,
  unione,
  vociRicerca,
  type DatiElenco,
  type ModificaVariante,
} from "@/domain/gestione-ingredienti";
import { CATEGORIE, PROPRIETA } from "@/domain/ingredienti";
import { suggerisciIngredienti } from "@/domain/suggerimenti";
import { normalizzaNome } from "@/domain/testo";
import { cn } from "@/lib/utils";
import { SceltaProprieta } from "./proprieta";
import { BARRA } from "./scheda-famiglia";

const BASE = "/impostazioni/ingredienti";
const ricetteTesto = (n: number) => (n === 1 ? "1 ricetta" : `${n} ricette`);

/** Scheda di una variante (nuova se `id` è null): nome, proprietà, sinonimi, uso; sposta, unisci, elimina [RF-62]. */
export function SchedaVariante({
  id,
  famigliaId,
  dati,
  ricette,
}: {
  id: number | null;
  famigliaId: number;
  dati: DatiElenco;
  ricette: { id: number; titolo: string }[];
}) {
  const router = useRouter();
  const attuale = id === null ? undefined : dati.varianti.find((v) => v.id === id);
  const famiglia = dati.famiglie.find((f) => f.id === famigliaId)!;
  const generica = attuale ? eGenerica(attuale, dati.famiglie) : false;
  const iniziale: ModificaVariante = {
    id,
    familyId: famigliaId,
    nome: attuale?.nome ?? "",
    sinonimi: id === null ? [] : dati.sinonimi.filter((s) => s.variantId === id).map((s) => s.testo),
    glutine: attuale?.glutine ?? null,
    lattosio: attuale?.lattosio ?? null,
    carnePesce: attuale?.carnePesce ?? null,
    origineAnimale: attuale?.origineAnimale ?? null,
  };
  const [m, setM] = useState(iniziale);
  const [nuovoSinonimo, setNuovoSinonimo] = useState("");
  const [problemi, setProblemi] = useState<string[]>([]);
  const [salvato, setSalvato] = useState(false);
  const [finestra, setFinestra] = useState<"sposta" | "unisci" | "elimina" | null>(null);
  const [inCorso, avvia] = useTransition();

  const modificata = JSON.stringify(m) !== JSON.stringify(iniziale);
  const blocchi = id === null ? [] : problemiEliminazioneVariante(id, dati);

  const cambia = (p: Partial<ModificaVariante>) => {
    setM((x) => ({ ...x, ...p }));
    setSalvato(false);
  };

  function aggiungiSinonimo(t: string) {
    const n = normalizzaNome(t);
    if (n && n !== normalizzaNome(m.nome) && !m.sinonimi.some((s) => normalizzaNome(s) === n)) cambia({ sinonimi: [...m.sinonimi, t.trim()] });
    setNuovoSinonimo("");
  }

  function salva() {
    const p = problemiVariante(m, dati);
    if (p.length) return setProblemi(p);
    avvia(async () => {
      const esito = await salvaVarianteAzione(m);
      if (!esito.ok) return setProblemi(esito.problemi);
      setProblemi([]);
      if (id === null) router.push(`${BASE}/varianti/${esito.id}`);
      else setSalvato(true);
    });
  }

  return (
    <article className="flex flex-col gap-6">
      <Link href={BASE} className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary lg:hidden">
        <ChevronLeft aria-hidden className="size-5" />
        Ingredienti
      </Link>

      <header className="flex flex-col gap-1.5">
        <p className="text-sm text-muted-foreground">
          {id === null ? "Variante nuova di " : generica ? "Variante generica di " : "Variante di "}
          <Link href={`${BASE}/famiglie/${famiglia.id}`} className="font-semibold text-primary underline-offset-4 hover:underline">
            {famiglia.nome}
          </Link>{" "}
          · {famiglia.categoria}
        </p>
        <label htmlFor="var-nome" className="sr-only">
          Nome
        </label>
        <input
          id="var-nome"
          value={m.nome}
          readOnly={generica}
          placeholder="es. pelati"
          onChange={(e) => cambia({ nome: e.target.value })}
          className={cn(
            "min-h-12 border-0 border-b-[1.5px] border-dashed border-input bg-transparent font-heading text-[30px] font-semibold focus-visible:border-primary focus-visible:outline-none",
            generica && "border-transparent",
          )}
        />
        {generica && <p className="text-sm text-muted-foreground">Ha sempre il nome della famiglia: per cambiarlo, rinomina la famiglia.</p>}
        {id !== null && <p className="text-[15px] text-muted-foreground">{ricette.length ? <>Usata in <strong className="text-foreground">{ricetteTesto(ricette.length)}</strong></> : "Non usata in nessuna ricetta"}</p>}
      </header>

      <fieldset className="flex flex-col">
        <legend className={cn(etichetta, "mb-3")}>Proprietà</legend>
        <SceltaProprieta famiglia={famiglia} valori={m} onCambia={(p) => cambia(p)} />
      </fieldset>

      <section aria-labelledby="var-sinonimi" className="flex flex-col gap-2.5">
        <h2 id="var-sinonimi" className={etichetta}>
          Sinonimi · altri modi di scriverlo
        </h2>
        {m.sinonimi.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {m.sinonimi.map((s) => (
              <li key={s} className="flex items-center gap-0.5 rounded-full bg-secondary pl-3 text-[15px]">
                {s}
                <button
                  type="button"
                  aria-label={`Togli ${s}`}
                  onClick={() => cambia({ sinonimi: m.sinonimi.filter((x) => x !== s) })}
                  className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                >
                  <X aria-hidden className="size-3.5" strokeWidth={2.4} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <label htmlFor="var-sinonimo" className="sr-only">
          Aggiungi un sinonimo
        </label>
        <input
          id="var-sinonimo"
          value={nuovoSinonimo}
          placeholder="Aggiungi un sinonimo…"
          onChange={(e) => (e.target.value.endsWith(",") ? aggiungiSinonimo(e.target.value.slice(0, -1)) : setNuovoSinonimo(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              aggiungiSinonimo(nuovoSinonimo);
            }
          }}
          onBlur={() => nuovoSinonimo.trim() && aggiungiSinonimo(nuovoSinonimo)}
          className={campo}
        />
      </section>

      {ricette.length > 0 && (
        <section aria-labelledby="var-ricette" className="flex flex-col">
          <h2 id="var-ricette" className={cn(etichetta, "mb-1")}>
            Usata in
          </h2>
          <ul>
            {ricette.map((r, i) => (
              <li key={r.id} className={cn(i < ricette.length - 1 && "border-b border-dashed border-input")}>
                <Link href={`/ricette/${r.id}`} className="flex min-h-11 items-center font-heading text-[17px] hover:text-primary">
                  {r.titolo}
                </Link>
              </li>
            ))}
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

      {id !== null && !generica && (
        <section aria-label="Altre azioni" className="flex flex-col gap-2 border-t pt-4 md:flex-row md:flex-wrap">
          <button type="button" onClick={() => setFinestra("sposta")} className="flex min-h-12 items-center gap-2.5 rounded-xl border-[1.5px] border-input bg-card px-4 text-base hover:border-primary">
            <ArrowRight aria-hidden className="size-5 text-primary" />
            Sposta in un&apos;altra famiglia
          </button>
          <button type="button" onClick={() => setFinestra("unisci")} className="flex min-h-12 items-center gap-2.5 rounded-xl border-[1.5px] border-input bg-card px-4 text-base hover:border-primary">
            <GitMerge aria-hidden className="size-5 text-primary" />
            Unisci a un altro ingrediente…
          </button>
          {blocchi.length ? (
            <p className="flex items-start gap-2.5 rounded-xl bg-secondary px-4 py-2.5 text-[15px] text-muted-foreground md:basis-full">
              <Trash2 aria-hidden className="mt-0.5 size-4.5 shrink-0" />
              Non si può eliminare: {blocchi[0]}.
            </p>
          ) : (
            <button type="button" onClick={() => setFinestra("elimina")} className="flex min-h-12 items-center gap-2.5 px-2 text-base font-semibold text-primary">
              <Trash2 aria-hidden className="size-4.5" />
              Elimina
            </button>
          )}
        </section>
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
          onClick={salva}
          className="min-h-12 flex-[1.4] rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground disabled:opacity-50 lg:flex-none"
        >
          {inCorso ? "Salvo…" : salvato && !modificata ? "Salvato" : id === null ? "Aggiungi la variante" : "Salva modifiche"}
        </button>
      </div>

      {finestra === "sposta" && attuale && <FinestraSposta variante={attuale} dati={dati} onChiudi={() => setFinestra(null)} />}
      {finestra === "unisci" && attuale && <FinestraUnisci variante={attuale} dati={dati} onChiudi={() => setFinestra(null)} />}
      {finestra === "elimina" && attuale && (
        <Conferma
          titolo={`Eliminare «${attuale.nome}»?`}
          testo="Se ne vanno anche i suoi sinonimi."
          conferma={inCorso ? "Elimino…" : "Elimina"}
          pericolosa
          inCorso={inCorso}
          onConferma={() =>
            avvia(async () => {
              const esito = await eliminaVarianteAzione(attuale.id);
              if (esito.ok) router.push(`${BASE}/famiglie/${famiglia.id}`);
              else {
                setFinestra(null);
                setProblemi(esito.problemi);
              }
            })
          }
          onChiudi={() => setFinestra(null)}
        />
      )}
    </article>
  );
}

/** Foglio dal basso su telefono, finestra centrata da tablet in su. */
function Foglio({ titolo, sopra, children, onChiudi }: { titolo: string; sopra: string; children: React.ReactNode; onChiudi: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="foglio-titolo"
      onClose={onChiudi}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-3xl bg-card p-0 text-foreground shadow-2xl backdrop:bg-foreground/45 md:m-auto md:max-w-lg md:rounded-3xl"
    >
      <div className="flex flex-col gap-4 px-5 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:p-6">
        <span aria-hidden className="h-1.5 w-10 self-center rounded-full bg-input md:hidden" />
        <header className="flex flex-col gap-0.5">
          <p className="text-[13px] tracking-[0.12em] text-muted-foreground uppercase">{sopra}</p>
          <h2 id="foglio-titolo" className="text-2xl font-semibold">
            {titolo}
          </h2>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function Pulsanti({ conferma, disabilitato, inCorso, onConferma, onAnnulla }: { conferma: string; disabilitato: boolean; inCorso: boolean; onConferma: () => void; onAnnulla: () => void }) {
  return (
    <div className="flex gap-2.5">
      <button type="button" onClick={onAnnulla} className="min-h-13 flex-1 rounded-full border-[1.5px] border-input text-base font-semibold">
        Annulla
      </button>
      <button
        type="button"
        disabled={disabilitato || inCorso}
        onClick={onConferma}
        className="min-h-13 flex-[1.4] rounded-full bg-primary px-3 text-base font-semibold text-primary-foreground disabled:opacity-50"
      >
        {inCorso ? "Un momento…" : conferma}
      </button>
    </div>
  );
}

function FinestraSposta({ variante, dati, onChiudi }: { variante: DatiElenco["varianti"][number]; dati: DatiElenco; onChiudi: () => void }) {
  const router = useRouter();
  const [verso, setVerso] = useState<number | null>(null);
  const [problemi, setProblemi] = useState<string[]>([]);
  const [inCorso, avvia] = useTransition();
  const da = dati.famiglie.find((f) => f.id === variante.familyId)!;
  const esito = verso === null ? null : spostamento(variante.id, verso, dati);
  const destinazione = dati.famiglie.find((f) => f.id === verso);
  const cambi =
    esito?.ok && destinazione
      ? PROPRIETA.filter((p) => proprietaEffettive(da, variante)[p] !== proprietaEffettive(destinazione, esito.proprieta)[p]).map(
          (p) => `${NOMI_PROPRIETA[p]}: ${proprietaEffettive(da, variante)[p] ? "sì" : "no"} → ${proprietaEffettive(destinazione, esito.proprieta)[p] ? "sì" : "no"}`,
        )
      : [];
  const chiudi = () => onChiudi();

  return (
    <Foglio sopra="Sposta" titolo={`«${variante.nome}» va nella famiglia…`} onChiudi={onChiudi}>
      <select aria-label="Famiglia di destinazione" value={verso ?? ""} onChange={(e) => setVerso(Number(e.target.value))} className={campo}>
        <option value="" disabled>
          Scegli la famiglia…
        </option>
        {CATEGORIE.map((c) => {
          const fs = dati.famiglie.filter((f) => f.categoria === c && f.id !== da.id).sort((a, b) => a.nome.localeCompare(b.nome, "it"));
          return fs.length ? (
            <optgroup key={c} label={c}>
              {fs.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </optgroup>
          ) : null;
        })}
      </select>
      {esito && !esito.ok && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[15px] text-destructive">{esito.problemi.join(" · ")}</p>}
      {esito?.ok && (
        <div className="rounded-xl bg-secondary px-4 py-3 text-[15px]">
          <p className="font-semibold">Cosa succede</p>
          <p className="mt-1">{cambi.length ? `Le proprietà ereditate seguono la nuova famiglia: ${cambi.join(", ")}.` : "Le proprietà restano le stesse."}</p>
        </div>
      )}
      {problemi.length > 0 && <p className="text-[15px] text-destructive">{problemi.join(" · ")}</p>}
      <Pulsanti
        conferma="Sposta"
        disabilitato={!esito?.ok}
        inCorso={inCorso}
        onAnnulla={chiudi}
        onConferma={() =>
          verso !== null &&
          avvia(async () => {
            const r = await spostaVarianteAzione(variante.id, verso);
            if (r.ok) {
              router.refresh();
              chiudi();
            } else setProblemi(r.problemi);
          })
        }
      />
    </Foglio>
  );
}

function FinestraUnisci({ variante, dati, onChiudi }: { variante: DatiElenco["varianti"][number]; dati: DatiElenco; onChiudi: () => void }) {
  const router = useRouter();
  const [testo, setTesto] = useState("");
  const [scelta, setScelta] = useState<number | null>(null);
  const [problemi, setProblemi] = useState<string[]>([]);
  const [inCorso, avvia] = useTransition();
  const voci = useMemo(() => vociRicerca(dati).filter((v) => v.id !== variante.id), [dati, variante.id]);
  const suggeriti = useMemo(() => (testo.trim() ? suggerisciIngredienti(voci, testo, 5) : []), [voci, testo]);
  const destinazione = dati.varianti.find((v) => v.id === scelta);
  const esito = scelta === null ? null : unione(variante.id, scelta, dati);

  return (
    <Foglio sopra="Unisci un doppione" titolo={`«${variante.nome}» diventa…`} onChiudi={onChiudi}>
      <label htmlFor="unisci-cerca" className="sr-only">
        Ingrediente che resta
      </label>
      <input
        id="unisci-cerca"
        value={destinazione && !testo ? destinazione.nome : testo}
        placeholder="Cerca l'ingrediente che resta"
        autoComplete="off"
        onChange={(e) => {
          setTesto(e.target.value);
          setScelta(null);
        }}
        className={cn(campo, "font-semibold")}
      />
      {scelta === null && suggeriti.length > 0 && (
        <ul role="listbox" aria-label="Ingrediente che resta" className="-mt-2 flex flex-col rounded-xl border border-input bg-background p-1.5">
          {suggeriti.map((s) => (
            <li key={s.id} role="option" aria-selected={false}>
              <button
                type="button"
                onClick={() => {
                  setScelta(s.id);
                  setTesto("");
                }}
                className="flex min-h-11 w-full flex-col justify-center rounded-lg px-2.5 py-1.5 text-left hover:bg-secondary"
              >
                <span className="text-base font-semibold">{s.nome}</span>
                <span className="text-[13px] text-muted-foreground">
                  {s.famiglia}
                  {s.usi > 0 ? ` · in ${ricetteTesto(s.usi)}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {esito && !esito.ok && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[15px] text-destructive">{esito.problemi.join(" · ")}</p>}
      {esito?.ok && destinazione && (
        <div className="rounded-xl bg-secondary px-4 py-3 text-[15px]">
          <p className="font-semibold">Cosa succede</p>
          <ul className="mt-1 list-disc pl-5 leading-snug">
            {esito.effetti.ricette > 0 && (
              <li>
                le <strong>{ricetteTesto(esito.effetti.ricette)}</strong> che usano «{variante.nome}» passano a «{destinazione.nome}»
              </li>
            )}
            {esito.effetti.nuoviSinonimi.length > 0 && (
              <li>
                {esito.effetti.nuoviSinonimi.map((s) => `«${s}»`).join(", ")} {esito.effetti.nuoviSinonimi.length === 1 ? "diventa sinonimo" : "diventano sinonimi"} di «{destinazione.nome}»
              </li>
            )}
            <li>«{variante.nome}» sparisce dall&apos;elenco</li>
          </ul>
        </div>
      )}
      {problemi.length > 0 && <p className="text-[15px] text-destructive">{problemi.join(" · ")}</p>}
      <Pulsanti
        conferma={destinazione ? `Unisci a «${destinazione.nome}»` : "Unisci"}
        disabilitato={!esito?.ok}
        inCorso={inCorso}
        onAnnulla={onChiudi}
        onConferma={() =>
          scelta !== null &&
          avvia(async () => {
            const r = await unisciVariantiAzione(variante.id, scelta);
            if (r.ok) router.push(`${BASE}/varianti/${scelta}`);
            else setProblemi(r.problemi);
          })
        }
      />
    </Foglio>
  );
}
