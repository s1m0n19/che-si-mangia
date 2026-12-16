"use client";

import { ChevronLeft, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Foglio } from "@/components/foglio";
import { ScegliIngrediente } from "@/components/ingredienti/scegli-ingrediente";
import type { DatiRicerca } from "@/data/ricerca";
import { NOMI_PORTATE } from "@/domain/formato";
import { cerca, NOMI_RESTRIZIONI, type Restrizione } from "@/domain/ricerca";
import type { DifficoltaMassima } from "@/domain/filtri";
import type { Attrezzo, Portata } from "@/domain/ricetta";
import type { TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { cn } from "@/lib/utils";
import {
  chip,
  ControlliAttrezzi,
  ControlliDifficolta,
  ControlliEsclusioni,
  ControlliPersone,
  ControlliPortata,
  ControlliRestrizioni,
  ControlliTempo,
  etichettaDifficoltaAttrezzi,
  etichettaTempo,
} from "./controlli";
import { useModoOffline } from "@/components/offline/contesto";
import { IdeeNuove, type IdeeMostrate } from "./idee-nuove";
import { Risultati } from "./risultati";
import { Sorprendimi } from "./sorprendimi";
import { TestoLibero } from "./testo-libero";

interface StatoRicerca {
  dichiarati: number[];
  staseraManca: number[];
  tempoMax: number | null;
  portata: Portata | null;
  persone: number | null;
  esclusi: number[];
  restrizioni: Restrizione[];
  difficoltaMax: DifficoltaMassima;
  senzaAttrezzi: Attrezzo[];
  /** Richiesta libera per l'IA e ultime idee ricevute [D98]: restano per la giornata, come la ricerca. */
  richiesta: string;
  idee: IdeeMostrate | null;
}

const VUOTO: StatoRicerca = {
  dichiarati: [],
  staseraManca: [],
  tempoMax: null,
  portata: null,
  persone: null,
  esclusi: [],
  restrizioni: [],
  difficoltaMax: null,
  senzaAttrezzi: [],
  richiesta: "",
  idee: null,
};
const CHIAVE = "che-si-mangia:ricerca";
const oggi = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-GG nell'ora locale

/**
 * La ricerca in corso si ricorda per la giornata (tornando da una ricetta si ritrova tutto);
 * il giorno dopo riparte vuota, e con lei "stasera manca…" [CA-04].
 */
function statoSalvato(): StatoRicerca {
  try {
    const x = JSON.parse(localStorage.getItem(CHIAVE) ?? "null") as { giorno: string; stato: StatoRicerca } | null;
    return x && x.giorno === oggi() ? { ...VUOTO, ...x.stato } : VUOTO;
  } catch {
    return VUOTO;
  }
}

const nessunAbbonamento = () => () => {};

/** Monta la ricerca solo nel browser: lo stato iniziale viene dalla memoria locale. */
interface Proprieta {
  dati: DatiRicerca;
  tetto: TettoVisibile;
  /** Numero di idee in "Idee recenti". */
  recenti: number;
}

export function CosaCucino(p: Proprieta) {
  const nelBrowser = useSyncExternalStore(nessunAbbonamento, () => true, () => false);
  if (!nelBrowser) return <div className="h-96 animate-pulse rounded-2xl bg-muted" aria-busy="true" />;
  return <Ricerca {...p} />;
}

function Ricerca({ dati, tetto, recenti }: Proprieta) {
  const router = useRouter();
  const offline = useModoOffline();
  const [stato, setStato] = useState<StatoRicerca>(statoSalvato);
  const [foglio, setFoglio] = useState<"filtri" | "senza" | "manca" | null>(null);
  const [mostraRisultati, setMostraRisultati] = useState(false);
  const cambia = (p: Partial<StatoRicerca>) => setStato((s) => ({ ...s, ...p }));

  const catalogo = useMemo(() => new Map(dati.catalogo.map((i) => [i.variantId, i])), [dati.catalogo]);
  const base = useMemo(
    () => dati.base.filter((id) => catalogo.has(id)).sort((a, b) => catalogo.get(a)!.nome.localeCompare(catalogo.get(b)!.nome, "it")),
    [dati.base, catalogo],
  );
  const esito = useMemo(
    () => cerca(dati.ricette, catalogo, { ...stato, base, staseraManca: stato.staseraManca.filter((id) => base.includes(id)) }),
    [dati.ricette, catalogo, stato, base],
  );
  const totale = stato.dichiarati.length ? esito.fattibili.length + esito.mancaQualcosa.length : null;
  const nome = (id: number) => catalogo.get(id)?.nome ?? "";

  useEffect(() => {
    try {
      localStorage.setItem(CHIAVE, JSON.stringify({ giorno: oggi(), stato }));
    } catch {}
  }, [stato]);

  // La copia dei dati si aggiorna quando l'app torna in primo piano [ARCHITETTURA §4.1].
  useEffect(() => {
    if (offline) return;
    const aggiorna = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", aggiorna);
    return () => document.removeEventListener("visibilitychange", aggiorna);
  }, [router, offline]);

  const ingredienti = (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3">
        {stato.dichiarati.map((id) => (
          <span key={id} className="flex items-center gap-0.5 rounded-full bg-secondary py-1 pr-1 pl-3 text-[15px]">
            {nome(id)}
            <button
              type="button"
              aria-label={`Togli ${nome(id)}`}
              onClick={() => cambia({ dichiarati: stato.dichiarati.filter((x) => x !== id) })}
              className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
            >
              <X aria-hidden className="size-3.5" strokeWidth={2.4} />
            </button>
          </span>
        ))}
        <ScegliIngrediente
          voci={dati.voci}
          escludi={new Set(stato.dichiarati)}
          etichetta="Aggiungi un ingrediente che hai"
          segnaposto={stato.dichiarati.length ? "+ aggiungi…" : "Scrivi cosa hai: uova, zucchine…"}
          className="min-w-36 flex-1"
          campoClassName="min-h-10 border-0 bg-transparent px-1 focus-visible:border-0"
          onScegli={(s) => cambia({ dichiarati: [...stato.dichiarati, s.id] })}
        />
        <TestoLibero voci={dati.voci} gia={stato.dichiarati} tetto={tetto} onAggiungi={(ids) => cambia({ dichiarati: [...stato.dichiarati, ...ids.filter((id) => !stato.dichiarati.includes(id))] })} />
      </div>
      <p className="px-0.5 text-[13px] leading-snug text-muted-foreground">
        {base.length ? (
          <>
            Base fissa: {base.slice(0, 7).map(nome).join(", ")}
            {base.length > 7 ? "…" : ""} ·{" "}
            <button type="button" onClick={() => setFoglio("manca")} className="font-semibold text-primary underline-offset-4 hover:underline">
              Stasera manca…
            </button>
          </>
        ) : (
          <>
            Base fissa vuota ·{" "}
            <Link href="/impostazioni/base-fissa" className="font-semibold text-primary">
              impostala
            </Link>
          </>
        )}
        {stato.staseraManca.length > 0 && (
          <span className="block text-destructive">Stasera manca: {stato.staseraManca.map(nome).join(", ")}</span>
        )}
      </p>
    </div>
  );

  const etichettaAttrezzi = etichettaDifficoltaAttrezzi(stato.difficoltaMax, stato.senzaAttrezzi);
  const etichettaSenza = stato.restrizioni.length + stato.esclusi.length === 0 ? "Senza…" : [...stato.restrizioni.map((r) => NOMI_RESTRIZIONI[r]), ...stato.esclusi.map((id) => `senza ${nome(id)}`)].join(", ");

  return (
    <div data-largo className="flex flex-col gap-5 lg:grid lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start lg:gap-10">
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-2">
          <Link href="/" aria-label="Indietro" className="-ml-3 flex size-11 items-center justify-center rounded-full hover:bg-muted lg:hidden">
            <ChevronLeft aria-hidden className="size-5.5" />
          </Link>
          <h1 className="flex-1 text-[30px] leading-tight font-semibold">Cosa hai?</h1>
          {JSON.stringify(stato) !== JSON.stringify(VUOTO) && (
            <button type="button" onClick={() => setStato(VUOTO)} className="min-h-10 px-2 text-sm text-muted-foreground hover:text-foreground">
              Ricomincia
            </button>
          )}
        </div>
        {ingredienti}

        {/* Telefono: filtri rapidi che aprono i fogli */}
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:hidden">
          <button type="button" onClick={() => setFoglio("filtri")} className={chip(stato.tempoMax !== null, true)}>
            {stato.tempoMax === null ? "Tempo" : etichettaTempo(stato.tempoMax)}
          </button>
          <button type="button" onClick={() => setFoglio("filtri")} className={chip(stato.portata !== null, true)}>
            {stato.portata === null ? "Portata" : NOMI_PORTATE[stato.portata]}
          </button>
          <button type="button" onClick={() => setFoglio("filtri")} className={chip(stato.persone !== null, true)}>
            {stato.persone === null ? "Persone" : `${stato.persone} ${stato.persone === 1 ? "persona" : "persone"}`}
          </button>
          <button type="button" onClick={() => setFoglio("senza")} className={cn(chip(stato.restrizioni.length + stato.esclusi.length > 0, true), "max-w-64 truncate")}>
            {etichettaSenza}
          </button>
          <button type="button" onClick={() => setFoglio("filtri")} className={cn(chip(etichettaAttrezzi !== null, true), "max-w-64 truncate")}>
            {etichettaAttrezzi ?? "Difficoltà e attrezzi"}
          </button>
        </div>

        {/* Tablet e computer: filtri sempre visibili */}
        <div className="hidden flex-col gap-5 lg:flex">
          <ControlliTempo valore={stato.tempoMax} onCambia={(tempoMax) => cambia({ tempoMax })} piccolo />
          <ControlliPortata valore={stato.portata} onCambia={(portata) => cambia({ portata })} piccolo />
          <ControlliPersone valore={stato.persone} onCambia={(persone) => cambia({ persone })} />
          <ControlliDifficolta valore={stato.difficoltaMax} onCambia={(difficoltaMax) => cambia({ difficoltaMax })} piccolo />
          <ControlliAttrezzi valore={stato.senzaAttrezzi} onCambia={(senzaAttrezzi) => cambia({ senzaAttrezzi })} piccolo />
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-muted-foreground">Senza…</span>
            <ControlliRestrizioni valore={stato.restrizioni} onCambia={(restrizioni) => cambia({ restrizioni })} compatti />
          </div>
          <ControlliEsclusioni valore={stato.esclusi} onCambia={(esclusi) => cambia({ esclusi })} voci={dati.voci} catalogo={catalogo} conSpiegazione={false} />
        </div>
      </div>

      <div className="flex flex-col gap-5 lg:pt-2">
        <Sorprendimi esito={esito} persone={stato.persone} restrizioni={stato.restrizioni} />
        {stato.dichiarati.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-input p-6 text-center text-base text-muted-foreground">
            Scrivi gli ingredienti che hai: le ricette compaiono mentre scrivi. Oppure chiedi qualche idea all&apos;IA.
          </p>
        ) : stato.idee && !mostraRisultati ? (
          // Con le idee in vista i risultati si riducono a una riga, per non allungare la pagina.
          <p className="text-[15px] text-muted-foreground">
            Fattibili subito ({esito.fattibili.length}) · Manca qualcosa ({esito.mancaQualcosa.length}){" "}
            <button type="button" onClick={() => setMostraRisultati(true)} className="min-h-10 font-semibold text-primary underline-offset-4 hover:underline">
              mostra
            </button>
          </p>
        ) : (
          <Risultati esito={esito} persone={stato.persone} restrizioni={stato.restrizioni} />
        )}
        {offline ? (
          <p className="rounded-2xl border border-dashed border-input p-4 text-sm text-muted-foreground">Le idee nuove dell&apos;IA tornano con la rete.</p>
        ) : (
          <IdeeNuove
            filtri={{
              dichiarati: stato.dichiarati,
              staseraManca: stato.staseraManca.filter((id) => base.includes(id)),
              esclusi: stato.esclusi,
              restrizioni: stato.restrizioni,
              tempoMax: stato.tempoMax,
              portata: stato.portata,
              persone: stato.persone,
              difficoltaMax: stato.difficoltaMax,
              senzaAttrezzi: stato.senzaAttrezzi,
            }}
            richiesta={stato.richiesta}
            idee={stato.idee}
            onRichiesta={(richiesta) => cambia({ richiesta })}
            onIdee={(idee) => {
              cambia({ idee });
              setMostraRisultati(false);
            }}
            tetto={tetto}
            recenti={recenti}
          />
        )}
      </div>

      {foglio === "filtri" && (
        <Foglio titolo="Filtri" onChiudi={() => setFoglio(null)}>
          <ControlliTempo valore={stato.tempoMax} onCambia={(tempoMax) => cambia({ tempoMax })} />
          <ControlliPortata valore={stato.portata} onCambia={(portata) => cambia({ portata })} />
          <ControlliPersone valore={stato.persone} onCambia={(persone) => cambia({ persone })} />
          <ControlliDifficolta valore={stato.difficoltaMax} onCambia={(difficoltaMax) => cambia({ difficoltaMax })} />
          <ControlliAttrezzi valore={stato.senzaAttrezzi} onCambia={(senzaAttrezzi) => cambia({ senzaAttrezzi })} />
          <PulsantiFoglio
            totale={totale}
            onAzzera={() => cambia({ tempoMax: null, portata: null, persone: null, difficoltaMax: null, senzaAttrezzi: [] })}
            onChiudi={() => setFoglio(null)}
          />
        </Foglio>
      )}
      {foglio === "senza" && (
        <Foglio titolo="Senza…" onChiudi={() => setFoglio(null)}>
          <ControlliRestrizioni valore={stato.restrizioni} onCambia={(restrizioni) => cambia({ restrizioni })} />
          <ControlliEsclusioni valore={stato.esclusi} onCambia={(esclusi) => cambia({ esclusi })} voci={dati.voci} catalogo={catalogo} />
          <PulsantiFoglio totale={totale} onAzzera={() => cambia({ restrizioni: [], esclusi: [] })} onChiudi={() => setFoglio(null)} />
        </Foglio>
      )}
      {foglio === "manca" && (
        <Foglio titolo="Stasera manca…" descrizione="Tocca ciò che oggi è finito. La base fissa non cambia e domani torna tutto disponibile." onChiudi={() => setFoglio(null)}>
          <div className="flex flex-wrap gap-2">
            {base.map((id) => {
              const manca = stato.staseraManca.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={manca}
                  onClick={() => cambia({ staseraManca: manca ? stato.staseraManca.filter((x) => x !== id) : [...stato.staseraManca, id] })}
                  className={cn(
                    "min-h-11 rounded-full border-[1.5px] px-3.5 text-[15px]",
                    manca ? "border-destructive bg-destructive/10 font-semibold text-destructive line-through" : "border-input hover:border-primary",
                  )}
                >
                  {nome(id)}
                </button>
              );
            })}
          </div>
          <Link href="/impostazioni/base-fissa" className="flex min-h-10 items-center text-sm font-semibold text-primary">
            Modifica la base fissa in Impostazioni
          </Link>
          <button type="button" onClick={() => setFoglio(null)} className="min-h-13 rounded-full bg-primary text-base font-semibold text-primary-foreground">
            Fatto
          </button>
        </Foglio>
      )}
    </div>
  );
}

function PulsantiFoglio({ totale, onAzzera, onChiudi }: { totale: number | null; onAzzera: () => void; onChiudi: () => void }) {
  return (
    <div className="flex gap-2.5">
      <button type="button" onClick={onAzzera} className="min-h-13 flex-1 rounded-full border-[1.5px] border-input text-base font-semibold">
        Azzera
      </button>
      <button type="button" onClick={onChiudi} className="min-h-13 flex-[1.6] rounded-full bg-primary text-base font-semibold text-primary-foreground">
        {totale === null ? "Fatto" : totale === 1 ? "Mostra 1 ricetta" : `Mostra ${totale} ricette`}
      </button>
    </div>
  );
}
