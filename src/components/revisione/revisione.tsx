"use client";

import { GripVertical, Plus, Sparkles, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { eliminaRicettaAzione, salvaRicettaAzione } from "@/app/(app)/ricette/azioni";
import { Conferma } from "@/components/conferma";
import { pulisciRicetta, type Origine } from "@/domain/archivio";
import type { PropostaIngrediente } from "@/domain/proposte";
import { NOMI_DIFFICOLTA, NOMI_PORTATE } from "@/domain/formato";
import { problemiRicetta } from "@/domain/regole";
import {
  moduloDa,
  moduloVuoto,
  nuovaChiave,
  passaggioVuoto,
  problemiModulo,
  ricettaDa,
  rigaInutilizzata,
  rigaVuota,
  sposta,
  type GruppoModulo,
  type ModuloRicetta,
  type PassaggioModulo,
  type RigaModulo,
} from "@/domain/revisione";
import { ATTREZZI, DIFFICOLTA, PORTATE, type Ricetta } from "@/domain/ricetta";
import { nomiRiconosciuti, type ElencoPerRevisione, type VoceIngrediente } from "@/domain/suggerimenti";
import { normalizzaNome } from "@/domain/testo";
import { cn } from "@/lib/utils";
import { CampoTag } from "./campo-tag";
import { FoglioIngrediente } from "./foglio-ingrediente";
import { RiepilogoNuovi } from "./riepilogo-nuovi";
import { RigaIngrediente } from "./riga-ingrediente";
import { campo, casella, etichetta, pulsanteIcona, pulsanteTratteggiato, titoloSezione } from "./stili";
import { useRiordino } from "./usa-riordino";

export type ModoRevisione =
  | { tipo: "nuova"; origine: Origine; linkOrigine: string | null; ricettaDiPartenzaId: number | null; idea?: { id: number; indice: number } }
  | { tipo: "modifica"; id: number };


/** Problemi delle regole riscritti per chi compila: "ingrediente 3 (sale): …" resta comprensibile così com'è. */
function problemiPerUtente(m: ModuloRicetta): string[] {
  const p = problemiModulo(m);
  const r = ricettaDa(m);
  return r ? [...p, ...problemiRicetta(pulisciRicetta(r))] : p;
}

/**
 * Schermata di revisione (SPEC §6.2, RF-13, RF-14): inserimento e modifica di una ricetta,
 * interamente a mano [CA-08]. Le fasi 5 e 6 la riusano precompilata dall'IA.
 */
export function Revisione({
  iniziale,
  modo,
  elenco,
  tagUsati,
  indietro,
  proposte = [],
  avviso,
  variante = false,
}: {
  iniziale: Ricetta | null;
  modo: ModoRevisione;
  elenco: ElencoPerRevisione;
  tagUsati: { nome: string; ricette: number }[];
  /** Dove torna "Annulla". */
  indietro: string;
  /** Classificazioni proposte dall'IA per gli ingredienti nuovi (fase 5) [D95]. */
  proposte?: PropostaIngrediente[];
  /** Avviso in cima, es. "Preparata dall'IA…" (fase 5). */
  avviso?: string;
  /** Variante preparata dall'IA (fase 6): niente "Elimina", e uscendo senza salvare si chiede conferma. */
  variante?: boolean;
}) {
  const router = useRouter();
  const [modulo, setModulo] = useState<ModuloRicetta>(() => (iniziale ? moduloDa(iniziale) : moduloVuoto()));
  const [partenza] = useState(() => JSON.stringify(ricettaDa(modulo)));
  const [voci, setVoci] = useState<VoceIngrediente[]>(elenco.voci);
  const [aperte, setAperte] = useState<Set<string>>(new Set());
  const [nuovo, setNuovo] = useState<{ nome: string; riga: string | null; proposta?: PropostaIngrediente } | null>(null);
  const [problemi, setProblemi] = useState<string[]>([]);
  const [chiedi, setChiedi] = useState<"uscita" | "eliminazione" | null>(null);
  const [inCorso, avvia] = useTransition();
  const salvata = useRef(false);
  const avvisi = useRef<HTMLDivElement>(null);

  const riconosciuti = useMemo(() => nomiRiconosciuti(voci), [voci]);
  const nonRiconosciuto = (r: RigaModulo) => r.ingrediente.trim() !== "" && !riconosciuti.has(normalizzaNome(r.ingrediente));
  const propostaPer = (nome: string) => proposte.find((p) => normalizzaNome(p.nome) === normalizzaNome(nome));
  // Proposte ancora da confermare: ingrediente presente in qualche riga e non ancora nell'elenco.
  const righeTutte = modulo.gruppi.flatMap((g) => g.righe);
  const proposteAperte = proposte.filter(
    (p) => !riconosciuti.has(normalizzaNome(p.nome)) && righeTutte.some((r) => normalizzaNome(r.ingrediente) === normalizzaNome(p.nome)),
  );
  // Una ricetta nuova già precompilata (IA, link) andrebbe persa uscendo: conta come modificata.
  const modificato = (modo.tipo === "nuova" && iniziale !== null) || variante || JSON.stringify(ricettaDa(modulo)) !== partenza;

  useEffect(() => {
    if (!modificato) return;
    const avvisa = (e: BeforeUnloadEvent) => {
      if (!salvata.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", avvisa);
    return () => window.removeEventListener("beforeunload", avvisa);
  }, [modificato]);

  // --- modifiche al modulo ---
  const cambia = (p: Partial<ModuloRicetta>) => setModulo((m) => ({ ...m, ...p }));
  const cambiaGruppi = (f: (g: GruppoModulo[]) => GruppoModulo[]) => setModulo((m) => ({ ...m, gruppi: f(m.gruppi) }));
  const cambiaRighe = (g: string, f: (r: RigaModulo[]) => RigaModulo[]) =>
    cambiaGruppi((gs) => gs.map((x) => (x.chiave === g ? { ...x, righe: f(x.righe) } : x)));
  const cambiaRiga = (g: string, r: string, p: Partial<RigaModulo>) => cambiaRighe(g, (rs) => rs.map((x) => (x.chiave === r ? { ...x, ...p } : x)));

  function aggiungiRiga(g: string) {
    const riga = rigaVuota();
    cambiaRighe(g, (rs) => [...rs, riga]);
  }

  function eliminaRiga(g: string, r: string) {
    cambiaGruppi((gs) => {
      const dopo = gs.map((x) => (x.chiave === g ? { ...x, righe: x.righe.filter((y) => y.chiave !== r) } : x));
      // Un gruppo rimasto vuoto sparisce, ma resta sempre almeno una riga.
      const pieni = dopo.filter((x) => x.righe.length > 0);
      return pieni.length ? pieni : [{ ...dopo[0], righe: [rigaVuota()] }];
    });
  }

  function spostaInGruppo(da: string, r: string, a: string) {
    cambiaGruppi((gs) => {
      const riga = gs.find((x) => x.chiave === da)?.righe.find((y) => y.chiave === r);
      if (!riga || da === a) return gs;
      return gs
        .map((x) =>
          x.chiave === da ? { ...x, righe: x.righe.filter((y) => y.chiave !== r) } : x.chiave === a ? { ...x, righe: [...x.righe, riga] } : x,
        )
        .filter((x) => x.righe.length > 0);
    });
  }

  function dividiInGruppi(si: boolean) {
    setModulo((m) =>
      si
        ? { ...m, divisoInGruppi: true }
        : { ...m, divisoInGruppi: false, gruppi: [{ chiave: m.gruppi[0].chiave, nome: "", righe: m.gruppi.flatMap((g) => g.righe) }] },
    );
  }

  function aggiungiGruppo() {
    setModulo((m) => ({ ...m, divisoInGruppi: true, gruppi: [...m.gruppi, { chiave: nuovaChiave(), nome: "", righe: [rigaVuota()] }] }));
  }

  /** "Togli gruppo": le sue righe passano al gruppo precedente (o al successivo), nulla si perde. */
  function togliGruppo(g: string) {
    cambiaGruppi((gs) => {
      const i = gs.findIndex((x) => x.chiave === g);
      if (gs.length < 2 || i < 0) return gs;
      const j = i > 0 ? i - 1 : 1;
      return gs
        .map((x, k) => (k === j ? { ...x, righe: j < i ? [...x.righe, ...gs[i].righe] : [...gs[i].righe, ...x.righe] } : x))
        .filter((_, k) => k !== i);
    });
  }

  function ingredienteCreato(voce: VoceIngrediente) {
    setVoci((v) => [...v, voce]);
    if (nuovo) {
      // La riga da cui si è partiti e tutte quelle con lo stesso nome prendono il nome confermato.
      const { riga, nome } = nuovo;
      const stesso = (r: RigaModulo) => r.chiave === riga || normalizzaNome(r.ingrediente) === normalizzaNome(nome);
      cambiaGruppi((gs) => gs.map((g) => ({ ...g, righe: g.righe.map((r) => (stesso(r) ? { ...r, ingrediente: voce.nome } : r)) })));
    }
  }

  // --- salvataggio ---
  function salva(come: "nuova" | "aggiorna") {
    const daClassificare = modulo.gruppi
      .flatMap((g) => g.righe)
      .filter((r) => !rigaInutilizzata(r) && nonRiconosciuto(r))
      .map((r) => r.ingrediente.trim());
    const p = [...problemiPerUtente(modulo), ...[...new Set(daClassificare)].map((n) => `«${n}» non è nell'elenco: classificalo`)];
    const ricetta = ricettaDa(modulo);
    if (p.length || !ricetta) return mostra(p);

    avvia(async () => {
      const esito = await salvaRicettaAzione(
        ricetta,
        come === "aggiorna" && modo.tipo === "modifica"
          ? { tipo: "aggiorna", id: modo.id }
          : modo.tipo === "nuova"
            ? modo
            : { tipo: "nuova", origine: "manuale", linkOrigine: null, ricettaDiPartenzaId: modo.id },
      );
      if (esito.ok) {
        salvata.current = true;
        router.push(`/ricette/${esito.id}`);
      } else mostra([...esito.problemi, ...esito.mancanti.map((n) => `«${n}» non è nell'elenco: classificalo`)]);
    });
  }

  function mostra(p: string[]) {
    setProblemi(p);
    requestAnimationFrame(() => avvisi.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  function esci() {
    if (modificato) setChiedi("uscita");
    else router.push(indietro);
  }

  const pulsanti =
    modo.tipo === "modifica" ? (
      <>
        <button
          type="button"
          disabled={inCorso}
          onClick={() => salva("nuova")}
          className="min-h-13 flex-1 rounded-full border-[1.5px] border-primary px-5 text-base font-semibold text-primary disabled:opacity-60 lg:min-h-12 lg:flex-none"
        >
          Salva come nuova
        </button>
        <button
          type="button"
          disabled={inCorso}
          onClick={() => salva("aggiorna")}
          className="min-h-13 flex-1 rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground disabled:opacity-60 lg:min-h-12 lg:flex-none"
        >
          {inCorso ? "Salvo…" : "Aggiorna questa"}
        </button>
      </>
    ) : (
      <button
        type="button"
        disabled={inCorso}
        onClick={() => salva("nuova")}
        className="min-h-13 flex-1 rounded-full bg-primary px-8 text-base font-semibold text-primary-foreground disabled:opacity-60 lg:min-h-12 lg:flex-none"
      >
        {inCorso ? "Salvo…" : "Salva"}
      </button>
    );

  const gruppiConNome = modulo.divisoInGruppi ? modulo.gruppi : [];

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b bg-card py-3 pr-3 pl-2 pt-[max(0.75rem,env(safe-area-inset-top))] lg:px-8">
        <button type="button" onClick={esci} className="flex min-h-11 items-center gap-1 px-2 text-base font-semibold text-primary lg:-ml-2">
          <X aria-hidden className="size-5" strokeWidth={2} />
          Annulla
        </button>
        <h1 className="flex-1 text-center text-xl font-semibold lg:text-left lg:text-[26px]">
          {variante ? "Variante" : modo.tipo === "modifica" ? "Modifica ricetta" : "Nuova ricetta"}
        </h1>
        <span className="w-[92px] lg:hidden" />
        <div className="hidden gap-2.5 lg:flex">{pulsanti}</div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-5 pt-5 pb-32 lg:px-8 lg:pt-6 lg:pb-10">
        {/* Riquadri a tutta larghezza: sopra la griglia, così non si scontrano con le colonne */}
        {avviso && (
          <p className="flex items-start gap-2.5 rounded-xl bg-secondary px-4 py-3 text-[15px] leading-snug text-muted-foreground">
            <Sparkles aria-hidden className="mt-0.5 size-4.5 shrink-0 text-primary" />
            <span>{avviso}</span>
          </p>
        )}
        {proposteAperte.length > 0 && (
          <div>
            <RiepilogoNuovi
              proposte={proposteAperte}
              onCambia={(p) => setNuovo({ nome: p.nome, riga: righeTutte.find((r) => normalizzaNome(r.ingrediente) === normalizzaNome(p.nome))?.chiave ?? null, proposta: p })}
              onCreati={(nuove) => setVoci((v) => [...v, ...nuove])}
            />
          </div>
        )}
        {problemi.length > 0 && (
          <div ref={avvisi} role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4">
            <p className="font-semibold text-destructive">Prima di salvare sistema queste cose:</p>
            <ul className="mt-1 list-disc pl-5 text-[15px]">
              {problemi.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-x-10 gap-y-7 lg:grid-cols-[360px_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_1fr]">
        {/* Dati principali */}
        <section aria-label="Dati principali" className="flex flex-col gap-4 lg:col-start-1">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rev-titolo" className={etichetta}>
              Titolo
            </label>
            <textarea
              id="rev-titolo"
              rows={1}
              value={modulo.titolo}
              placeholder="Come si chiama?"
              onChange={(e) => cambia({ titolo: e.target.value.replace(/\n/g, " ") })}
              className={cn(campo, "field-sizing-content resize-none py-2.5 font-heading text-[22px] leading-tight font-semibold")}
            />
          </div>

          <fieldset className="flex flex-col">
            <legend className={cn(etichetta, "mb-2")}>Portata</legend>
            <div className="flex flex-wrap gap-2">
              {PORTATE.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={modulo.portata === p}
                  onClick={() => cambia({ portata: p })}
                  className={cn(
                    "min-h-11 rounded-full border-[1.5px] px-3.5 text-[15px]",
                    modulo.portata === p ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input hover:border-primary",
                  )}
                >
                  {NOMI_PORTATE[p]}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="flex flex-col gap-1.5">
              <span id="rev-persone" className={etichetta}>
                Persone
              </span>
              <div role="group" aria-labelledby="rev-persone" className="flex min-h-12 items-center justify-between rounded-lg border-[1.5px] border-input bg-background">
                <button
                  type="button"
                  aria-label="Meno persone"
                  disabled={modulo.porzioni <= 1}
                  onClick={() => cambia({ porzioni: modulo.porzioni - 1 })}
                  className="h-11 w-9 text-[22px] text-primary disabled:opacity-40"
                >
                  −
                </button>
                <output aria-live="polite" className="text-lg font-semibold">
                  {modulo.porzioni}
                </output>
                <button type="button" aria-label="Più persone" onClick={() => cambia({ porzioni: modulo.porzioni + 1 })} className="h-11 w-9 text-[22px] text-primary">
                  +
                </button>
              </div>
            </div>
            {(
              [
                ["tempoPreparazione", "Preparaz.", "Tempo di preparazione in minuti"],
                ["tempoCottura", "Cottura", "Tempo di cottura in minuti"],
              ] as const
            ).map(([k, testo, descrizione]) => (
              <div key={k} className="flex flex-col gap-1.5">
                <label htmlFor={`rev-${k}`} className={etichetta}>
                  <span aria-hidden>{testo}</span>
                  <span className="sr-only">{descrizione}</span>
                </label>
                <div className="flex min-h-12 items-center gap-1 rounded-lg border-[1.5px] border-input bg-background px-2.5 focus-within:border-primary">
                  <input
                    id={`rev-${k}`}
                    inputMode="numeric"
                    value={modulo[k]}
                    onChange={(e) => cambia({ [k]: e.target.value } as Partial<ModuloRicetta>)}
                    className="w-full min-w-0 bg-transparent text-lg font-semibold focus:outline-none"
                  />
                  <span className="text-sm text-muted-foreground">min</span>
                </div>
              </div>
            ))}
          </div>

          <fieldset className="flex flex-col">
            <legend className={cn(etichetta, "mb-2")}>Difficoltà</legend>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICOLTA.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={modulo.difficolta === d}
                  onClick={() => cambia({ difficolta: modulo.difficolta === d ? null : d })}
                  className={cn(
                    "min-h-11 rounded-lg border-[1.5px] text-[15px]",
                    modulo.difficolta === d ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input hover:border-primary",
                  )}
                >
                  {NOMI_DIFFICOLTA[d]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col">
            <legend className={cn(etichetta, "mb-2")}>Attrezzi che servono</legend>
            <div className="flex flex-wrap gap-2">
              {ATTREZZI.map((a) => {
                const scelto = modulo.attrezzatura.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={scelto}
                    onClick={() => cambia({ attrezzatura: scelto ? modulo.attrezzatura.filter((x) => x !== a) : [...modulo.attrezzatura, a] })}
                    className={cn(
                      "min-h-10 rounded-full border-[1.5px] px-3 text-[14px]",
                      scelto ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input hover:border-primary",
                    )}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[13px] text-muted-foreground">Solo quello che non tutti hanno o che a volte vuoi evitare: pentole, padelle e fruste non contano.</p>
          </fieldset>
        </section>

        {/* Ingredienti e passaggi: colonna destra su schermi grandi */}
        <div className="flex min-w-0 flex-col gap-8 lg:col-start-2 lg:row-span-4 lg:row-start-1">
          <section aria-labelledby="rev-ingredienti" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 id="rev-ingredienti" className={titoloSezione}>
                Ingredienti
              </h2>
              <label className="flex min-h-11 items-center gap-2 text-[15px]">
                <input type="checkbox" checked={modulo.divisoInGruppi} onChange={(e) => dividiInGruppi(e.target.checked)} className={casella} />
                Dividi in gruppi
              </label>
            </div>
            <div aria-hidden className="hidden grid-cols-[28px_80px_112px_minmax(0,1.3fr)_minmax(0,1fr)_56px_44px] gap-2 px-1.5 text-[13px] font-semibold text-muted-foreground md:grid">
              <span />
              <span>Quantità</span>
              <span>Unità</span>
              <span>Ingrediente</span>
              <span>Nota</span>
              <span className="text-center">Facolt.</span>
              <span />
            </div>
            {modulo.gruppi.map((g) => (
              <Gruppo
                key={g.chiave}
                gruppo={g}
                conNome={modulo.divisoInGruppi}
                togliibile={modulo.gruppi.length > 1}
                gruppiConNome={gruppiConNome}
                voci={voci}
                aperte={aperte}
                nonRiconosciuto={nonRiconosciuto}
                onNome={(nome) => cambiaGruppi((gs) => gs.map((x) => (x.chiave === g.chiave ? { ...x, nome } : x)))}
                onTogli={() => togliGruppo(g.chiave)}
                onApri={(r, si) =>
                  setAperte((a) => {
                    const n = new Set(a);
                    if (si) n.add(r);
                    else n.delete(r);
                    return n;
                  })
                }
                onCambia={(r, p) => cambiaRiga(g.chiave, r, p)}
                onNuovo={(r, nome) => nome && setNuovo({ nome, riga: r, proposta: propostaPer(nome) })}
                onElimina={(r) => eliminaRiga(g.chiave, r)}
                onSposta={(da, a) => cambiaRighe(g.chiave, (rs) => sposta(rs, da, a))}
                onSpostaInGruppo={(r, a) => spostaInGruppo(g.chiave, r, a)}
              />
            ))}
            <div className="flex gap-2">
              <button type="button" onClick={() => aggiungiRiga(modulo.gruppi.at(-1)!.chiave)} className={cn(pulsanteTratteggiato, "flex-1 md:flex-none")}>
                <Plus aria-hidden className="size-4.5" />
                Ingrediente
              </button>
              <button type="button" onClick={aggiungiGruppo} className={cn(pulsanteTratteggiato, "flex-1 border-input text-muted-foreground md:flex-none")}>
                <Plus aria-hidden className="size-4.5" />
                Gruppo
              </button>
            </div>
          </section>

          <Passaggi passaggi={modulo.passaggi} onCambia={(passaggi) => cambia({ passaggi })} />
        </div>

        <section aria-labelledby="rev-tag" className="flex flex-col gap-2.5 lg:col-start-1">
          <h2 id="rev-tag" className={titoloSezione}>
            Tag
          </h2>
          <CampoTag tag={modulo.tag} onCambia={(tag) => cambia({ tag })} usati={tagUsati} />
        </section>

        <section aria-labelledby="rev-note" className="flex flex-col gap-2 lg:col-start-1">
          <h2 id="rev-note" className={titoloSezione}>
            Note
          </h2>
          <textarea
            aria-labelledby="rev-note"
            rows={3}
            value={modulo.note}
            placeholder="Consigli, varianti, da dove viene…"
            onChange={(e) => cambia({ note: e.target.value })}
            className={cn(campo, "field-sizing-content min-h-24 resize-none py-2.5 leading-snug")}
          />
        </section>

        {modo.tipo === "modifica" && !variante && (
          <div className="lg:col-start-1">
            <button type="button" onClick={() => setChiedi("eliminazione")} className="flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-primary">
              <Trash2 aria-hidden className="size-4.5" />
              Elimina ricetta
            </button>
          </div>
        )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2.5 border-t bg-card px-4 pt-3 pb-[max(1.1rem,env(safe-area-inset-bottom))] shadow-[0_-6px_18px_rgb(0_0_0/0.06)] lg:hidden">
        {pulsanti}
      </div>

      {nuovo && (
        <FoglioIngrediente key={nuovo.nome} nome={nuovo.nome} propostaIA={nuovo.proposta} famiglie={elenco.famiglie} onChiudi={() => setNuovo(null)} onCreato={ingredienteCreato} />
      )}
      {chiedi === "uscita" && (
        <Conferma
          titolo="Uscire senza salvare?"
          testo="Le modifiche fatte qui andranno perse."
          conferma="Esci senza salvare"
          annulla="Continua a modificare"
          pericolosa
          onConferma={() => {
            salvata.current = true;
            router.push(indietro);
          }}
          onChiudi={() => setChiedi(null)}
        />
      )}
      {chiedi === "eliminazione" && modo.tipo === "modifica" && (
        <Conferma
          titolo="Eliminare la ricetta?"
          testo="Non si può annullare."
          conferma={inCorso ? "Elimino…" : "Elimina"}
          pericolosa
          inCorso={inCorso}
          onConferma={() =>
            avvia(async () => {
              salvata.current = true;
              await eliminaRicettaAzione(modo.id);
            })
          }
          onChiudi={() => setChiedi(null)}
        />
      )}
    </div>
  );
}

function Gruppo({
  gruppo,
  conNome,
  togliibile,
  gruppiConNome,
  voci,
  aperte,
  nonRiconosciuto,
  onNome,
  onTogli,
  onApri,
  onCambia,
  onNuovo,
  onElimina,
  onSposta,
  onSpostaInGruppo,
}: {
  gruppo: GruppoModulo;
  conNome: boolean;
  togliibile: boolean;
  gruppiConNome: GruppoModulo[];
  voci: VoceIngrediente[];
  aperte: Set<string>;
  nonRiconosciuto: (r: RigaModulo) => boolean;
  onNome: (nome: string) => void;
  onTogli: () => void;
  onApri: (riga: string, aperta: boolean) => void;
  onCambia: (riga: string, p: Partial<RigaModulo>) => void;
  onNuovo: (riga: string, nome: string) => void;
  onElimina: (riga: string) => void;
  onSposta: (da: number, a: number) => void;
  onSpostaInGruppo: (riga: string, gruppo: string) => void;
}) {
  const riordino = useRiordino(gruppo.righe.length, onSposta);
  const idNome = useId();
  return (
    <div className="flex flex-col gap-2">
      {conNome && (
        <div className="mt-1 flex items-center gap-2">
          <label className="sr-only" htmlFor={idNome}>
            Nome del gruppo
          </label>
          <input
            id={idNome}
            value={gruppo.nome}
            placeholder="Nome del gruppo, es. Per la base"
            onChange={(e) => onNome(e.target.value)}
            aria-invalid={!gruppo.nome.trim() || undefined}
            className="min-h-10 flex-1 border-0 border-b-[1.5px] border-dashed border-input bg-transparent font-heading text-[17px] text-primary italic placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:outline-none"
          />
          {togliibile && (
            <button type="button" onClick={onTogli} className="min-h-11 px-2 text-sm text-muted-foreground hover:text-foreground">
              Togli gruppo
            </button>
          )}
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {gruppo.righe.map((r, i) => (
          <li key={r.chiave} ref={riordino.elemento(i)}>
            <RigaIngrediente
              riga={r}
              indice={i}
              totale={gruppo.righe.length}
              gruppi={gruppiConNome}
              gruppoChiave={gruppo.chiave}
              voci={voci}
              nonRiconosciuto={nonRiconosciuto(r)}
              aperta={aperte.has(r.chiave)}
              trascinata={riordino.trascinato === i}
              maniglia={riordino.maniglia(i)}
              onApri={(si) => onApri(r.chiave, si)}
              onCambia={(p) => onCambia(r.chiave, p)}
              onNuovo={(nome) => onNuovo(r.chiave, nome)}
              onElimina={() => onElimina(r.chiave)}
              onSposta={(a) => onSposta(i, a)}
              onSpostaInGruppo={(a) => onSpostaInGruppo(r.chiave, a)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Passaggi({ passaggi, onCambia }: { passaggi: PassaggioModulo[]; onCambia: (p: PassaggioModulo[]) => void }) {
  const riordino = useRiordino(passaggi.length, (da, a) => onCambia(sposta(passaggi, da, a)));
  return (
    <section aria-labelledby="rev-passaggi" className="flex flex-col gap-2.5">
      <h2 id="rev-passaggi" className={titoloSezione}>
        Passaggi
      </h2>
      <ol className="flex flex-col gap-2.5">
        {passaggi.map((p, i) => (
          <li
            key={p.chiave}
            ref={riordino.elemento(i)}
            className={cn("flex items-start gap-1.5 rounded-xl", riordino.trascinato === i && "bg-card py-1.5 shadow-lg")}
          >
            <span aria-hidden className="w-7 shrink-0 pt-2.5 text-center font-heading text-xl font-semibold text-primary">
              {i + 1}
            </span>
            <textarea
              aria-label={`Passaggio ${i + 1}`}
              rows={2}
              value={p.testo}
              placeholder={i === 0 ? "Cosa si fa per primo?" : ""}
              onChange={(e) => onCambia(passaggi.map((x) => (x.chiave === p.chiave ? { ...x, testo: e.target.value } : x)))}
              className={cn(campo, "field-sizing-content min-h-20 flex-1 resize-none py-2.5 leading-snug", riordino.trascinato === i && "border-primary")}
            />
            <div className="flex shrink-0 flex-col">
              <button type="button" aria-label={`Sposta il passaggio ${i + 1}`} {...riordino.maniglia(i)} className={cn(pulsanteIcona, "w-9")}>
                <GripVertical aria-hidden className="size-4.5" />
              </button>
              {passaggi.length > 1 && (
                <button
                  type="button"
                  aria-label={`Elimina il passaggio ${i + 1}`}
                  onClick={() => onCambia(passaggi.filter((x) => x.chiave !== p.chiave))}
                  className={cn(pulsanteIcona, "w-9")}
                >
                  <Trash2 aria-hidden className="size-4" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => onCambia([...passaggi, passaggioVuoto()])} className={cn(pulsanteTratteggiato, "md:self-start")}>
        <Plus aria-hidden className="size-4.5" />
        Passaggio
      </button>
    </section>
  );
}
