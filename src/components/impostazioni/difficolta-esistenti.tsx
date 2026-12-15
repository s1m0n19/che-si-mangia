"use client";

import { LoaderCircle, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { proponiDifficoltaAzione, salvaDifficoltaAzione, type Proposta } from "@/app/(app)/impostazioni/difficolta/azioni";
import { RigaCosto, type TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { Foglio } from "@/components/foglio";
import { NOMI_DIFFICOLTA } from "@/domain/formato";
import { ATTREZZI, DIFFICOLTA, RICETTE_PER_GRUPPO } from "@/domain/ricetta";
import { cn } from "@/lib/utils";

type Stato =
  | { fase: "inizio"; errore: string | null }
  | { fase: "attesa"; fatte: number }
  | { fase: "proposte"; proposte: Proposta[]; scelte: Set<number>; errore: string | null }
  | { fase: "salvataggio"; proposte: Proposta[]; scelte: Set<number> }
  | { fase: "fatto"; salvate: number };

/**
 * Difficoltà e attrezzi per le ricette che non li hanno (fase 9): l'IA propone a gruppi, tu confermi
 * o correggi; nulla si scrive senza "Salva".
 */
export function DifficoltaEsistenti({ ricette, tetto }: { ricette: { id: number; titolo: string }[]; tetto: TettoVisibile }) {
  const router = useRouter();
  const [stato, setStato] = useState<Stato>({ fase: "inizio", errore: null });
  const [inModifica, setInModifica] = useState<number | null>(null);
  const titolo = new Map(ricette.map((r) => [r.id, r.titolo]));

  async function chiedi() {
    const proposte: Proposta[] = [];
    for (let i = 0; i < ricette.length; i += RICETTE_PER_GRUPPO) {
      setStato({ fase: "attesa", fatte: i });
      const r = await proponiDifficoltaAzione({ ids: ricette.slice(i, i + RICETTE_PER_GRUPPO).map((x) => x.id) }).catch(() => ({ ok: false as const, messaggio: "Connessione interrotta: riprova." }));
      if (!r.ok) {
        // Le proposte già arrivate restano: si possono salvare e richiedere le altre dopo.
        if (proposte.length) return setStato({ fase: "proposte", proposte, scelte: new Set(proposte.map((p) => p.id)), errore: r.messaggio });
        return setStato({ fase: "inizio", errore: r.messaggio });
      }
      proposte.push(...r.proposte);
    }
    setStato({ fase: "proposte", proposte, scelte: new Set(proposte.map((p) => p.id)), errore: null });
  }

  async function salva() {
    if (stato.fase !== "proposte") return;
    const voci = stato.proposte.filter((p) => stato.scelte.has(p.id));
    setStato({ fase: "salvataggio", proposte: stato.proposte, scelte: stato.scelte });
    const r = await salvaDifficoltaAzione({ voci }).catch(() => ({ ok: false }));
    if (!r.ok) return setStato({ ...stato, errore: "Il salvataggio non è riuscito: riprova." });
    setStato({ fase: "fatto", salvate: voci.length });
    router.refresh();
  }

  function correggi(id: number, p: Partial<Proposta>) {
    if (stato.fase !== "proposte") return;
    setStato({ ...stato, proposte: stato.proposte.map((x) => (x.id === id ? { ...x, ...p } : x)) });
  }

  if (stato.fase === "fatto")
    return (
      <p role="status" className="rounded-2xl border bg-card p-4 text-base">
        Salvate difficoltà e attrezzi per {stato.salvate === 1 ? "1 ricetta" : `${stato.salvate} ricette`}.
      </p>
    );

  if (!ricette.length) return <p className="rounded-2xl border bg-card p-4 text-base">Tutte le ricette hanno già la difficoltà indicata.</p>;

  if (stato.fase === "inizio" || stato.fase === "attesa")
    return (
      <div className="flex flex-col gap-3">
        <p className="text-[15px] leading-snug text-muted-foreground">
          {ricette.length === 1 ? "1 ricetta non ha" : `${ricette.length} ricette non hanno`} ancora difficoltà e attrezzi. L&apos;IA li propone in una passata sola; poi confermi o correggi
          prima di salvare.
        </p>
        {stato.fase === "inizio" && stato.errore && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
            {stato.errore}
          </p>
        )}
        {tetto.livello === "bloccato" ? (
          <RigaCosto tetto={tetto} />
        ) : (
          <>
            <button
              type="button"
              disabled={stato.fase === "attesa"}
              onClick={chiedi}
              className="flex min-h-13 items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-70"
            >
              {stato.fase === "attesa" ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <Sparkles aria-hidden className="size-5" />}
              {stato.fase === "attesa" ? `Preparo le proposte… ${stato.fatte} di ${ricette.length}` : "Chiedi le proposte"}
            </button>
            <p className="text-[13px] text-muted-foreground">Costa pochi centesimi in tutto ({Math.ceil(ricette.length / RICETTE_PER_GRUPPO)} richieste all&apos;IA).</p>
          </>
        )}
      </div>
    );

  const { proposte, scelte } = stato;
  const salvando = stato.fase === "salvataggio";
  const aperta = proposte.find((p) => p.id === inModifica);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[15px] leading-snug text-muted-foreground">Togli la spunta a quelle da lasciare vuote, o correggi con «Modifica».</p>
      {stato.fase === "proposte" && stato.errore && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
          {stato.errore} Intanto puoi salvare queste.
        </p>
      )}
      <ul>
        {proposte.map((p) => (
          <li key={p.id} className="flex items-start gap-3 border-b border-dashed border-input py-3 last:border-b-0">
            <input
              type="checkbox"
              aria-label={`Salva la proposta per ${titolo.get(p.id)}`}
              checked={scelte.has(p.id)}
              disabled={salvando}
              onChange={() => {
                const n = new Set(scelte);
                if (n.has(p.id)) n.delete(p.id);
                else n.add(p.id);
                if (stato.fase === "proposte") setStato({ ...stato, scelte: n });
              }}
              className="mt-1 size-6 shrink-0 accent-primary"
            />
            <span className="flex flex-1 flex-col gap-1.5">
              <span className="font-heading text-lg leading-snug">{titolo.get(p.id)}</span>
              <span className="flex flex-wrap items-center gap-1.5 text-sm">
                <strong>{p.difficolta ?? "difficoltà non indicata"}</strong>
                {p.attrezzatura.length ? (
                  p.attrezzatura.map((a) => (
                    <span key={a} className="rounded-full bg-secondary px-2.5 py-0.5">
                      {a}
                    </span>
                  ))
                ) : (
                  <span className="text-muted-foreground">nessun attrezzo particolare</span>
                )}
              </span>
            </span>
            <button type="button" disabled={salvando} onClick={() => setInModifica(p.id)} className="min-h-10 px-2 text-sm font-semibold text-primary">
              Modifica
            </button>
          </li>
        ))}
      </ul>
      <button type="button" disabled={salvando || scelte.size === 0} onClick={salva} className="min-h-13 rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-60">
        {salvando ? "Salvo…" : `Salva ${scelte.size === 1 ? "la proposta" : `le ${scelte.size} proposte`}`}
      </button>

      {aperta && (
        <Foglio titolo={titolo.get(aperta.id) ?? ""} sopra="Difficoltà e attrezzi" onChiudi={() => setInModifica(null)}>
          <div className="grid grid-cols-3 gap-2">
            {DIFFICOLTA.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={aperta.difficolta === d}
                onClick={() => correggi(aperta.id, { difficolta: aperta.difficolta === d ? null : d })}
                className={cn("min-h-11 rounded-lg border-[1.5px] text-[15px]", aperta.difficolta === d ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input")}
              >
                {NOMI_DIFFICOLTA[d]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {ATTREZZI.map((a) => {
              const scelto = aperta.attrezzatura.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  aria-pressed={scelto}
                  onClick={() => correggi(aperta.id, { attrezzatura: scelto ? aperta.attrezzatura.filter((x) => x !== a) : ATTREZZI.filter((x) => x === a || aperta.attrezzatura.includes(x)) })}
                  className={cn("min-h-10 rounded-full border-[1.5px] px-3 text-[14px]", scelto ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input")}
                >
                  {a}
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => setInModifica(null)} className="min-h-13 rounded-full bg-primary font-semibold text-primary-foreground">
            Fatto
          </button>
        </Foglio>
      )}
    </div>
  );
}
