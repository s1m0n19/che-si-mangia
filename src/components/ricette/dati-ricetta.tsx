import { formattaMinuti, NOMI_PORTATE } from "@/domain/formato";
import type { Ricetta } from "@/domain/ricetta";

/** Riga dei dati (portata, tempi, difficoltà) e attrezzi che servono (fase 9), sotto il titolo. */
export function DatiRicetta({ ricetta: r }: { ricetta: Ricetta }) {
  const dati = [
    NOMI_PORTATE[r.portata],
    r.tempoPreparazioneMin !== null ? `preparazione ${formattaMinuti(r.tempoPreparazioneMin)}` : null,
    r.tempoCotturaMin !== null ? `cottura ${formattaMinuti(r.tempoCotturaMin)}` : null,
  ].filter(Boolean);
  return (
    <>
      <p className="text-base text-muted-foreground">
        {dati.join(" · ")}
        {r.difficolta && (
          <>
            {" · "}
            <strong className="font-semibold text-foreground">{r.difficolta}</strong>
          </>
        )}
      </p>
      {r.attrezzatura.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-foreground/80">Serve:</span>
          {r.attrezzatura.map((a) => (
            <span key={a} className="rounded-full bg-secondary px-3 py-1">
              {a}
            </span>
          ))}
        </p>
      )}
    </>
  );
}
