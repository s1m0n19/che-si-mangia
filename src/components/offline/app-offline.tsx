"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- senza rete servono navigazioni complete, che il service worker serve con l'app offline */

import { ChevronLeft, ChevronRight, CookingPot, ShoppingCart, WifiOff } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { ModalitaCucina, chiaveOffline, statoLocale } from "@/components/cucina/modalita-cucina";
import { NavigazioneBase } from "@/components/navigazione";
import { CosaCucino } from "@/components/ricerca/cosa-cucino";
import { CorpoRicetta, PersoneRicetta } from "@/components/ricette/corpo-ricetta";
import { Cuore } from "@/components/ricette/cuore";
import { DatiRicetta } from "@/components/ricette/dati-ricetta";
import { ElencoRicette } from "@/components/ricette/elenco-ricette";
import { ListaSpesa } from "@/components/spesa/lista-spesa";
import { giornoDi, leggiRestrizioni, spunteValide } from "@/domain/cucina";
import { vistaDa, type CopiaOffline, type Vista } from "@/domain/offline";
import { codaSpunte, leggiCopia } from "@/lib/offline";
import { BarraOffline } from "./barra-offline";
import { ModoOffline } from "./contesto";

const nessunAbbonamento = () => () => {};

/**
 * App senza rete (fase 10): il service worker la serve al posto di qualsiasi pagina che non si apre.
 * Sceglie la vista dall'indirizzo e legge la copia dei dati sul dispositivo; gli stessi componenti
 * dell'app, con ciò che chiede il server nascosto (ModoOffline).
 */
export function AppOffline() {
  const nelBrowser = useSyncExternalStore(nessunAbbonamento, () => true, () => false);
  if (!nelBrowser) return <div className="min-h-dvh animate-pulse bg-muted/40" aria-busy="true" />;
  return <Contenuto />;
}

function Contenuto() {
  const [copia, setCopia] = useState<CopiaOffline | null | undefined>(undefined);
  const [{ vista, pathname, parametri }] = useState(() => ({
    vista: vistaDa(location.pathname),
    pathname: location.pathname,
    parametri: new URLSearchParams(location.search),
  }));

  useEffect(() => {
    leggiCopia().then(setCopia);
  }, []);

  // Senza rete la navigazione dell'app non può chiedere le pagine al server: ogni link diventa una
  // navigazione completa, che il service worker serve di nuovo con questa pagina.
  useEffect(() => {
    const clic = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      location.assign(url.href);
    };
    document.addEventListener("click", clic, true);
    return () => document.removeEventListener("click", clic, true);
  }, []);

  if (copia === undefined) return <div className="min-h-dvh animate-pulse bg-muted/40" aria-busy="true" />;

  const contenuto = copia === null ? <SenzaCopia /> : <VistaOffline vista={vista} copia={copia} parametri={parametri} />;
  if (vista.tipo === "cucina" && copia)
    return (
      <ModoOffline>
        <BarraOffline sempre />
        {contenuto}
      </ModoOffline>
    );
  return (
    <ModoOffline>
      <BarraOffline sempre />
      <div className="flex min-h-full flex-1 flex-col md:flex-row">
        <NavigazioneBase pathname={pathname} />
        <main className="flex-1 px-5 pt-8 pb-28 md:px-10 md:pb-10">
          <div className="mx-auto w-full max-w-3xl has-[[data-largo]]:max-w-6xl">{contenuto}</div>
        </main>
      </div>
    </ModoOffline>
  );
}

function SenzaCopia() {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-[32px] leading-tight font-semibold">Senza rete</h1>
      <p className="rounded-2xl border bg-card p-4 text-base leading-snug">
        Su questo dispositivo non c&apos;è ancora una copia delle ricette. Apri l&apos;app una volta con la rete: la copia si prepara da sola e da lì in poi ricette, cucina e lista
        della spesa funzionano anche senza.
      </p>
    </div>
  );
}

function Nota({ children }: { children: ReactNode }) {
  return <p className="rounded-lg bg-secondary px-3 py-2.5 text-[13px] leading-snug text-muted-foreground">{children}</p>;
}

function Indietro({ href, testo }: { href: string; testo: string }) {
  return (
    <a href={href} className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary">
      <ChevronLeft aria-hidden className="size-5" />
      {testo}
    </a>
  );
}

function VistaOffline({ vista, copia, parametri }: { vista: Vista; copia: CopiaOffline; parametri: URLSearchParams }) {
  const oggi = giornoDi(new Date());
  const cottura = copia.giorno === oggi ? copia.cottura : [];

  switch (vista.tipo) {
    case "archivio": {
      const tag = [...new Set(copia.archivio.flatMap((r) => r.tag))].sort((a, b) => a.localeCompare(b, "it"));
      return (
        <div className="flex flex-col gap-5">
          <h1 className="text-4xl leading-tight font-semibold">Ricette</h1>
          <ElencoRicette ricette={copia.archivio} tag={tag} />
        </div>
      );
    }

    case "ricetta": {
      const voce = copia.ricette.find((r) => r.id === vista.id);
      if (!voce) return <NonTrovata />;
      const r = voce.ricetta;
      const richieste = Number(parametri.get("persone"));
      const persone = Number.isInteger(richieste) && richieste >= 1 && richieste <= 99 ? richieste : (cottura.find((c) => c.recipeId === vista.id)?.persone ?? r.porzioni);
      const restrizioni = leggiRestrizioni(parametri.get("senza") ?? undefined);
      return (
        <PersoneRicetta iniziali={persone}>
          <article data-largo className="flex flex-col gap-7">
            <Indietro href={parametri.get("da") === "cerca" ? "/cosa-cucino" : "/ricette"} testo={parametri.get("da") === "cerca" ? "Cosa cucino?" : "Ricette"} />
            <header className="flex flex-col gap-3">
              <div className="flex items-start gap-1">
                <h1 className="mr-2 flex-1 text-[34px] leading-tight font-semibold lg:text-[38px]">{r.titolo}</h1>
                <Cuore id={voce.id} preferito={voce.preferito} titolo={r.titolo} grande />
              </div>
              <DatiRicetta ricetta={r} />
            </header>
            <CorpoRicetta cucina={`/ricette/${voce.id}/cucina`} ricetta={r} proprietaRighe={voce.proprietaRighe} personeIniziali={persone} restrizioni={restrizioni} />
            <Nota>Senza rete: modifica, varianti, sostituzioni e lista della spesa da questa pagina tornano con la rete.</Nota>
          </article>
        </PersoneRicetta>
      );
    }

    case "cucina": {
      const voce = copia.ricette.find((r) => r.id === vista.id);
      if (!voce) return <NonTrovata />;
      const r = voce.ricetta;
      const sulDispositivo = statoLocale(chiaveOffline(vista.id));
      const dalServer = cottura.find((c) => c.recipeId === vista.id);
      const richieste = Number(parametri.get("persone"));
      const base = sulDispositivo ?? dalServer ?? { persone: r.porzioni, ingredientiSpuntati: [], passaggiSpuntati: [] };
      return (
        <ModalitaCucina
          salvataggio={{ tipo: "offline", id: vista.id }}
          uscita={`/ricette/${vista.id}`}
          ricetta={r}
          proprietaRighe={voce.proprietaRighe}
          restrizioni={leggiRestrizioni(parametri.get("senza") ?? undefined)}
          iniziale={{
            persone: Number.isInteger(richieste) && richieste >= 1 && richieste <= 99 ? richieste : base.persone,
            ingredientiSpuntati: spunteValide(base.ingredientiSpuntati, r.ingredienti.length),
            passaggiSpuntati: spunteValide(base.passaggiSpuntati, r.passaggi.length),
          }}
        />
      );
    }

    case "spesa":
      return (
        <div className="flex flex-col gap-4">
          <Indietro href="/" testo="Cucino" />
          <h1 className="text-[32px] leading-tight font-semibold">Lista della spesa</h1>
          <ListaSpesa voci={copia.spesa} />
        </div>
      );

    case "cosa-cucino":
      return <CosaCucino dati={copia.ricerca} tetto={{ spesaEur: 0, tettoEur: 0, livello: "bloccato", riapre: "con la rete" }} recenti={0} />;

    case "non-disponibile":
      return (
        <div className="flex flex-col gap-4">
          <h1 className="text-[32px] leading-tight font-semibold">Serve la rete</h1>
          <p className="rounded-2xl border bg-card p-4 text-base leading-snug">
            {vista.cosa} richiede la rete. Senza, puoi consultare le ricette, cucinare, usare la lista della spesa e &quot;Cosa cucino?&quot;.
          </p>
          <a href="/" className="w-fit font-semibold text-primary">
            Torna a Cucino
          </a>
        </div>
      );

    default: {
      // In corso oggi: quelle della copia e quelle cucinate su questo dispositivo senza rete.
      const inCorso = copia.ricette.flatMap((r) => {
        const s = statoLocale(chiaveOffline(r.id)) ?? cottura.find((c) => c.recipeId === r.id);
        return s ? [{ id: r.id, titolo: r.ricetta.titolo, persone: s.persone }] : [];
      });
      const spuntate = new Map(codaSpunte().flatMap((s) => (s.tipo === "spesa" ? [[s.id, s.spuntata] as const] : [])));
      const daComprare = copia.spesa.filter((v) => !(spuntate.get(v.id) ?? v.spuntata)).length;
      return (
        <div className="flex flex-col gap-7">
          <header className="flex flex-col gap-1.5">
            <p className="text-[13px] tracking-[0.14em] text-muted-foreground uppercase">Che si mangia?</p>
            <h1 className="flex items-center gap-3 text-4xl leading-tight font-semibold">
              <WifiOff aria-hidden className="size-8 text-muted-foreground" strokeWidth={1.8} />
              Senza rete
            </h1>
          </header>
          <a href="/cosa-cucino" className="flex items-center gap-4 rounded-2xl bg-primary px-5 py-5.5 text-primary-foreground shadow-md">
            <CookingPot aria-hidden className="size-8 shrink-0" strokeWidth={1.7} />
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="font-heading text-[25px] font-semibold">Cosa cucino?</span>
              <span className="text-[15px]">Con le ricette salvate sul dispositivo</span>
            </span>
            <ChevronRight aria-hidden className="size-5.5 shrink-0" strokeWidth={2} />
          </a>
          <a href="/spesa" className="-mt-3 flex min-h-14 items-center gap-3.5 rounded-2xl border bg-card px-4 py-3">
            <ShoppingCart aria-hidden className="size-5.5 shrink-0 text-primary" strokeWidth={1.8} />
            <span className="flex-1 text-base font-semibold">Lista della spesa</span>
            <span className="text-sm text-muted-foreground">{daComprare === 0 ? "vuota" : `${daComprare} da comprare`}</span>
            <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
          </a>
          {inCorso.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-xl font-medium">In corso oggi</h2>
              {inCorso.map((r) => (
                <a key={r.id} href={`/ricette/${r.id}/cucina`} className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3">
                  <span className="flex flex-1 flex-col">
                    <span className="font-heading text-lg font-semibold">{r.titolo}</span>
                    <span className="text-sm text-muted-foreground">{r.persone} persone</span>
                  </span>
                  <span className="font-semibold text-primary">Riprendi</span>
                </a>
              ))}
            </section>
          )}
          <a href="/ricette" className="flex min-h-14 items-center justify-between rounded-2xl border bg-card px-4 py-3 text-base font-semibold">
            Tutte le ricette ({copia.ricette.length})
            <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
          </a>
          <Nota>Senza rete funzionano ricette, cucina, lista della spesa e &quot;Cosa cucino?&quot;. Le spunte si inviano da sole quando torna la rete; modifiche, aggiunte, IA e impostazioni tornano con lei.</Nota>
        </div>
      );
    }
  }
}

function NonTrovata() {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-[28px] leading-tight font-semibold">Ricetta non disponibile</h1>
      <p className="rounded-2xl border bg-card p-4 text-base">Questa ricetta non è nella copia sul dispositivo (forse è stata aggiunta da poco). Tornerà con la rete.</p>
      <a href="/ricette" className="w-fit font-semibold text-primary">
        Tutte le ricette
      </a>
    </div>
  );
}
