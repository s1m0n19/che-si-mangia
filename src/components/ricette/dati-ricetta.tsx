import { formattaMinuti, NOMI_DIFFICOLTA } from "@/domain/formato";
import type { Ricetta } from "@/domain/ricetta";

const etichetta = "text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase sm:tracking-[0.12em]";

/**
 * Riepilogo della ricetta sotto il titolo: tempi e difficoltà in una fascia compatta a colonne,
 * gli attrezzi che servono (fase 9) sotto. La portata sta nell'intestazione, sopra il titolo.
 */
export function DatiRicetta({ ricetta: r }: { ricetta: Ricetta }) {
  const voci = [
    r.tempoPreparazioneMin !== null ? { nome: "Preparazione", valore: formattaMinuti(r.tempoPreparazioneMin) } : null,
    r.tempoCotturaMin !== null ? { nome: "Cottura", valore: formattaMinuti(r.tempoCotturaMin) } : null,
    r.difficolta ? { nome: "Difficoltà", valore: NOMI_DIFFICOLTA[r.difficolta] } : null,
  ].filter((v) => v !== null);
  if (!voci.length && !r.attrezzatura.length) return null;

  return (
    <div className="flex max-w-xl flex-col border-y border-border">
      {voci.length > 0 && (
        <dl className="flex flex-wrap gap-y-3 py-3">
          {voci.map((v) => (
            <div key={v.nome} className="flex flex-col gap-0.5 border-border pr-3 not-last:mr-3 not-last:border-r sm:pr-6 sm:not-last:mr-6">
              <dt className={etichetta}>{v.nome}</dt>
              <dd className="font-heading text-[19px] leading-tight font-semibold">{v.valore}</dd>
            </div>
          ))}
        </dl>
      )}
      {r.attrezzatura.length > 0 && (
        <p className={voci.length ? "flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-dashed border-input py-2.5" : "flex flex-wrap items-baseline gap-x-2 gap-y-1 py-2.5"}>
          <span className={etichetta}>Attrezzi</span>
          <span className="text-[15px]">{r.attrezzatura.join(" · ")}</span>
        </p>
      )}
    </div>
  );
}
