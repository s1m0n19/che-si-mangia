"use client";

import { CookingPot } from "lucide-react";
import Link from "next/link";
import { createContext, useContext, useState, type ReactNode } from "react";
import type { Proprieta4 } from "@/domain/gestione-ingredienti";
import { daOmettere } from "@/domain/cucina";
import { formattaPersone, formattaQuantita } from "@/domain/formato";
import { passaggiPerPersone, type PezzoPassaggio } from "@/domain/passaggi";
import { righePerPersone } from "@/domain/porzioni";
import { NOMI_RESTRIZIONI, type Restrizione } from "@/domain/ricerca";
import type { Ricetta, RigaIngrediente } from "@/domain/ricetta";
import { NonCeLho, type DatiSostituzioni } from "@/components/sostituzioni/non-ce-lho";
import { cn } from "@/lib/utils";

export const AVVISO_ETICHETTE = "Indicazione basata sugli ingredienti: verifica le etichette dei prodotti confezionati e le contaminazioni.";

/** Righe raggruppate in ordine, con il nome del gruppo e la posizione originale [D83]. */
export function perGruppo<R extends Pick<RigaIngrediente, "gruppo">>(righe: R[]) {
  const gruppi: { nome: string | null; righe: { riga: R; indice: number }[] }[] = [];
  righe.forEach((riga, indice) => {
    const ultimo = gruppi.at(-1);
    if (ultimo && ultimo.nome === riga.gruppo) ultimo.righe.push({ riga, indice });
    else gruppi.push({ nome: riga.gruppo, righe: [{ riga, indice }] });
  });
  return gruppi;
}

const PersoneContesto = createContext<[number, (n: number) => void] | null>(null);

/** Persone scelte nella pagina ricetta, condivise con ciò che sta fuori dal corpo (es. "Invia"). */
export function PersoneRicetta({ iniziali, children }: { iniziali: number; children: ReactNode }) {
  const stato = useState(iniziali);
  return <PersoneContesto value={stato}>{children}</PersoneContesto>;
}

/** Persone della pagina: quelle condivise da `PersoneRicetta`, se c'è, altrimenti uno stato locale. */
export function usePersone(iniziali: number): [number, (n: number) => void] {
  const condivise = useContext(PersoneContesto);
  const locali = useState(iniziali);
  return condivise ?? locali;
}

/** Testo di un passaggio con le quantità ricalcolate in evidenza (solo se le persone sono cambiate). */
export function TestoPassaggio({ pezzi, evidenzia }: { pezzi: PezzoPassaggio[]; evidenzia: boolean }) {
  return pezzi.map((p, i) =>
    p.ricalcolata && evidenzia ? (
      <strong key={i} className="font-semibold text-primary">
        {p.testo}
        {p.arrotondato && (
          <sup title="Arrotondato" className="ml-0.5 text-xs font-normal text-muted-foreground">
            ≈<span className="sr-only"> arrotondato</span>
          </sup>
        )}
      </strong>
    ) : (
      <span key={i}>{p.testo}</span>
    ),
  );
}

/** Avviso per le quantità dei passaggi che non si sono potute ricalcolare. */
export function AvvisoPassaggi({ porzioni, nessunaRicalcolata }: { porzioni: number; nessunaRicalcolata: boolean }) {
  return (
    <p className="rounded-lg bg-secondary px-3 py-2 text-[14px] leading-snug text-muted-foreground">
      {nessunaRicalcolata ? "Le quantità" : "Le altre quantità"} scritte nei passaggi sono per {formattaPersone(porzioni)}.
    </p>
  );
}

/** Selettore delle persone con pulsanti grandi [D46]. */
export function Porzioni({ persone, onCambia, riferimento }: { persone: number; onCambia: (n: number) => void; riferimento?: number }) {
  return (
    <div className="flex items-center gap-3">
      {riferimento !== undefined && (
        <span className="flex flex-1 flex-col">
          <span id="porzioni-titolo" className="text-[15px] font-semibold">
            Persone
          </span>
          <span className="text-[13px] text-muted-foreground">la ricetta è per {riferimento}</span>
        </span>
      )}
      <div role="group" aria-labelledby={riferimento !== undefined ? "porzioni-titolo" : undefined} aria-label={riferimento === undefined ? "Persone" : undefined} className="flex items-center gap-1 rounded-full border-[1.5px] border-input p-1">
        <button type="button" aria-label="Meno persone" disabled={persone <= 1} onClick={() => onCambia(persone - 1)} className="size-11 rounded-full bg-secondary text-[22px] disabled:opacity-40">
          −
        </button>
        <output aria-live="polite" className="min-w-10 text-center text-[19px] font-semibold">
          {persone}
        </output>
        <button type="button" aria-label="Più persone" disabled={persone >= 99} onClick={() => onCambia(persone + 1)} className="size-11 rounded-full bg-primary text-[22px] text-primary-foreground disabled:opacity-40">
          +
        </button>
      </div>
    </div>
  );
}

/**
 * Corpo della pagina ricetta: persone regolabili al volo con dosi ricalcolate [RF-43, §11.5],
 * pulsante "Cucina", avviso e facoltativi da omettere se si arriva con restrizioni [RF-46, RNF-15].
 */
export function CorpoRicetta({
  cucina,
  etichettaCucina = "Cucina",
  ricetta: r,
  proprietaRighe,
  personeIniziali,
  restrizioni,
  sostituzioni,
  children,
}: {
  /** Indirizzo della modalità cucina (senza parametri). */
  cucina: string;
  etichettaCucina?: string;
  ricetta: Ricetta;
  proprietaRighe: Proprieta4[];
  personeIniziali: number;
  restrizioni: Restrizione[];
  /** Altro sotto il pulsante della cucina (es. "Salva nel ricettario" per una ricetta generata). */
  children?: ReactNode;
  /** "Non ce l'ho" sugli ingredienti (solo ricette dell'archivio). */
  sostituzioni?: DatiSostituzioni;
}) {
  const [persone, setPersone] = usePersone(personeIniziali);
  const righe = righePerPersone(r.ingredienti, r.porzioni, persone);
  const omettere = daOmettere(r.ingredienti.map((x, i) => ({ facoltativo: x.facoltativo, proprieta: proprietaRighe[i] })), restrizioni);
  const ricalcolata = persone !== r.porzioni;
  const parametri = new URLSearchParams({ persone: String(persone) });
  if (restrizioni.length) parametri.set("senza", restrizioni.join(","));
  const nomiOmessi = [...omettere].map((i) => r.ingredienti[i].ingrediente);
  const passi = passaggiPerPersone(r.passaggi, r.ingredienti, r.porzioni, persone);

  return (
    <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-14">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5">
          <Porzioni persone={persone} onCambia={setPersone} riferimento={r.porzioni} />
          <Link
            href={`${cucina}?${parametri}`}
            className="flex min-h-14 items-center justify-center gap-2.5 rounded-xl bg-primary font-heading text-[22px] font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none"
          >
            <CookingPot aria-hidden className="size-6" strokeWidth={1.8} />
            {etichettaCucina}
          </Link>
          {children}
        </div>

        {restrizioni.length > 0 && (
          <p className="-mt-2 rounded-lg bg-secondary px-3 py-2.5 text-[13px] leading-snug text-muted-foreground lg:hidden">
            {nomiOmessi.length > 0 && (
              <strong className="text-foreground first-letter:uppercase">
                {restrizioni.map((x) => NOMI_RESTRIZIONI[x]).join(" e ")} se ometti {nomiOmessi.join(", ")}.{" "}
              </strong>
            )}
            {AVVISO_ETICHETTE}
          </p>
        )}

        <section aria-labelledby="ric-ingredienti" className="flex flex-col">
          <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
            <h2 id="ric-ingredienti" className="text-2xl font-medium">
              Ingredienti
            </h2>
            <span className="text-sm text-muted-foreground">per {formattaPersone(persone)}</span>
          </div>
          {ricalcolata && righe.some((x) => x.arrotondato) && <p className="mt-2 text-[13px] text-muted-foreground">≈ = arrotondato per {formattaPersone(persone)}</p>}
          {perGruppo(righe).map((g, k) => (
            <div key={k} className="flex flex-col">
              {g.nome && <h3 className={cn("mb-0.5 font-heading text-lg text-primary italic", k === 0 ? "mt-4" : "mt-7")}>{g.nome}</h3>}
              <ul className="flex flex-col">
                {g.righe.map(({ riga, indice }) => {
                  const omessa = omettere.has(indice);
                  return (
                    <li key={indice} className={cn("flex items-start gap-3 border-b border-dashed border-input py-3 text-[17px] leading-snug last:border-b-0", omessa && "text-muted-foreground")}>
                      <span className={cn("w-26 shrink-0 font-semibold tabular-nums", omessa && "line-through")}>
                        {formattaQuantita(riga)}
                        {riga.arrotondato && (
                          <sup title="Arrotondato" className="ml-0.5 text-xs font-normal text-muted-foreground">
                            ≈<span className="sr-only"> arrotondato</span>
                          </sup>
                        )}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span>
                          <span className={cn(omessa && "line-through")}>{riga.ingrediente}</span>
                          {omessa ? (
                            <span className="text-[15px] font-semibold text-destructive"> · da omettere</span>
                          ) : (
                            riga.facoltativo && (
                              <span className="ml-2 inline-block rounded-full border border-input px-2 align-[2px] text-[12px] leading-[1.6] text-muted-foreground">facoltativo</span>
                            )
                          )}
                        </span>
                        {riga.nota && <span className="text-[15px] text-muted-foreground">{riga.nota}</span>}
                        {riga.valoreOriginale && <span className="text-sm text-muted-foreground">nella ricetta originale: {riga.valoreOriginale}</span>}
                      </span>
                      {sostituzioni && !omessa && (
                        <span className="-my-2 self-center">
                          <NonCeLho dati={sostituzioni} indice={indice} nome={riga.ingrediente} quantita={formattaQuantita(riga)} persone={persone} restrizioni={restrizioni} discreto />
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
      </div>

      <div className="flex max-w-[38rem] flex-col gap-10">
        <section aria-labelledby="ric-passaggi" className="flex flex-col">
          <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
            <h2 id="ric-passaggi" className="text-2xl font-medium">
              Passaggi
            </h2>
            <span className="text-sm text-muted-foreground">{r.passaggi.length === 1 ? "1 passaggio" : `${r.passaggi.length} passaggi`}</span>
          </div>
          {ricalcolata && passi.altreQuantita && (
            <div className="mt-3">
              <AvvisoPassaggi porzioni={r.porzioni} nessunaRicalcolata={!passi.passaggi.flat().some((p) => p.ricalcolata)} />
            </div>
          )}
          <ol className="flex flex-col">
            {passi.passaggi.map((p, i) => (
              <li key={i} className="flex gap-4 border-b border-dashed border-input py-5 last:border-b-0">
                <span aria-hidden className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-heading text-[17px] font-semibold text-primary">
                  {i + 1}
                </span>
                <p className="flex-1 text-[17px] leading-[1.7] whitespace-pre-line">
                  <TestoPassaggio pezzi={p} evidenzia={ricalcolata} />
                </p>
              </li>
            ))}
          </ol>
        </section>

        {r.note && (
          <section aria-labelledby="ric-note" className="flex flex-col gap-2 rounded-2xl border bg-card p-5">
            <h2 id="ric-note" className="text-xl font-medium">
              Note
            </h2>
            <p className="text-base leading-relaxed whitespace-pre-line">{r.note}</p>
          </section>
        )}

        {restrizioni.length > 0 && (
          <p className="hidden rounded-lg bg-secondary px-3 py-2.5 text-[13px] leading-snug text-muted-foreground lg:block">
            {nomiOmessi.length > 0 && (
              <strong className="text-foreground first-letter:uppercase">
                {restrizioni.map((x) => NOMI_RESTRIZIONI[x]).join(" e ")} se ometti {nomiOmessi.join(", ")}.{" "}
              </strong>
            )}
            {AVVISO_ETICHETTE}
          </p>
        )}
      </div>
    </div>
  );
}
