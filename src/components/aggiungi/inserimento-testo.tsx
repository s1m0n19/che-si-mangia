"use client";

import { Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { strutturaTestoAzione } from "@/app/(app)/aggiungi/azioni";
import { Revisione } from "@/components/revisione/revisione";
import { formattaEuro } from "@/domain/tetto";
import type { ElencoPerRevisione } from "@/domain/suggerimenti";
import type { EsitoStrutturazione } from "@/import/strutturazione";
import { AttesaIA } from "./attesa-ia";

export interface TettoVisibile {
  spesaEur: number;
  tettoEur: number;
  livello: "ok" | "avviso" | "bloccato";
  riapre: string;
}

/** Riga discreta sul costo, o avviso del tetto [D93]. */
export function RigaCosto({ tetto }: { tetto: TettoVisibile }) {
  if (tetto.livello === "bloccato")
    return (
      <p role="status" className="rounded-xl bg-secondary px-3.5 py-3 text-sm text-muted-foreground">
        <strong className="text-foreground">Tetto di spesa IA raggiunto</strong> ({formattaEuro(tetto.spesaEur)} questo mese): torna disponibile {tetto.riapre}. Intanto puoi{" "}
        <Link href="/aggiungi/manuale" className="font-semibold text-primary">
          compilare a mano
        </Link>
        .
      </p>
    );
  return (
    <p className={tetto.livello === "avviso" ? "rounded-xl bg-secondary px-3.5 py-2.5 text-sm text-foreground" : "text-[13px] text-muted-foreground"}>
      {tetto.livello === "avviso"
        ? `Hai usato ${formattaEuro(tetto.spesaEur)} dei ${formattaEuro(tetto.tettoEur)} di questo mese.`
        : `Costa circa un centesimo · questo mese ${formattaEuro(tetto.spesaEur)} di ${formattaEuro(tetto.tettoEur)}`}
    </p>
  );
}

export function Intestazione({ titolo }: { titolo: string }) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-2 border-b bg-card py-3 pr-3 pl-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <Link href="/aggiungi" className="flex min-h-11 items-center gap-1 px-2 text-base font-semibold text-primary">
        <X aria-hidden className="size-5" strokeWidth={2} />
        Annulla
      </Link>
      <h1 className="flex-1 text-center text-xl font-semibold">{titolo}</h1>
      <span className="w-[92px]" />
    </header>
  );
}

/** "Incolla testo" [RF-10, RF-11, CA-07]: testo → IA → revisione precompilata; nulla si salva senza conferma. */
export function InserimentoTesto({
  elenco,
  tagUsati,
  tetto,
  fonte = null,
}: {
  elenco: ElencoPerRevisione;
  tagUsati: { nome: string; ricette: number }[];
  tetto: TettoVisibile;
  /** Link da cui viene il testo (es. un post copiato da un social, D96): resta con la ricetta. */
  fonte?: string | null;
}) {
  const sitoFonte = fonte ? new URL(fonte).hostname.replace(/^www\./, "") : null;
  const [testo, setTesto] = useState("");
  const [fase, setFase] = useState<"testo" | "attesa">("testo");
  const [esito, setEsito] = useState<EsitoStrutturazione | null>(null);

  if (esito?.ok)
    return (
      <Revisione
        iniziale={esito.ricetta}
        modo={fonte ? { tipo: "nuova", origine: "web", linkOrigine: fonte, ricettaDiPartenzaId: null } : { tipo: "nuova", origine: "manuale", linkOrigine: null, ricettaDiPartenzaId: null }}
        elenco={elenco}
        tagUsati={tagUsati}
        indietro="/aggiungi"
        proposte={esito.proposte}
        avviso={`Preparata dall'IA dal testo che hai incollato: controlla quantità e ingredienti prima di salvare.${sitoFonte ? ` Il link (${sitoFonte}) resterà con la ricetta.` : ""}`}
      />
    );

  async function prepara() {
    setFase("attesa");
    const r = await strutturaTestoAzione(testo).catch(
      (): EsitoStrutturazione => ({ ok: false, motivo: "non_disponibile", messaggio: "La richiesta non è arrivata al server. Controlla la connessione e riprova." }),
    );
    setEsito(r);
    setFase("testo");
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Intestazione titolo="Incolla testo" />
      {fase === "attesa" ? (
        <AttesaIA tappe={["Testo inviato", "Riconosco ingredienti, quantità e passaggi", "Preparo la revisione"]} />
      ) : (
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3.5 px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            Incolla una ricetta da un messaggio, una nota o un libro. Va bene anche scritta di fretta: l&apos;IA la mette in ordine e tu la controlli prima di salvare.
          </p>
          {sitoFonte && (
            <p className="rounded-xl bg-secondary px-3.5 py-2.5 text-sm text-muted-foreground">
              Fonte: <strong className="text-foreground">{sitoFonte}</strong> · il link resterà con la ricetta
            </p>
          )}
          <label htmlFor="testo-ricetta" className="sr-only">
            Testo della ricetta
          </label>
          <textarea
            id="testo-ricetta"
            value={testo}
            onChange={(e) => setTesto(e.target.value)}
            placeholder="Incolla qui la ricetta…"
            className="min-h-64 flex-1 resize-none rounded-2xl border-[1.5px] border-input bg-card p-3.5 text-base leading-relaxed focus-visible:border-primary focus-visible:outline-none"
          />
          {esito && !esito.ok && (
            <div role="alert" className="flex flex-col gap-2.5 rounded-2xl border border-destructive/40 bg-destructive/10 p-3.5">
              <p className="text-[15px] leading-snug">{esito.messaggio}</p>
              <Link href="/aggiungi/manuale" className="w-fit text-[15px] font-semibold text-primary">
                Compila a mano
              </Link>
            </div>
          )}
          <RigaCosto tetto={tetto} />
          <button
            type="button"
            disabled={tetto.livello === "bloccato" || testo.trim().length < 20}
            onClick={prepara}
            className="flex min-h-13.5 items-center justify-center gap-2 rounded-full bg-primary text-[17px] font-semibold text-primary-foreground disabled:opacity-50"
          >
            <Sparkles aria-hidden className="size-4.5" />
            {esito && !esito.ok ? "Riprova" : "Prepara la ricetta"}
          </button>
        </main>
      )}
    </div>
  );
}
