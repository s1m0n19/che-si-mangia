import Link from "next/link";
import { formattaMinuti, NOMI_PORTATE } from "@/domain/formato";
import { avvisoScadenza, descriviRichiesta, etichettaGiorno, vociRecenti, type RichiestaIdee, type VoceRecente } from "@/domain/idee";
import { cn } from "@/lib/utils";

/** Le prime voci restano in vista; le altre si aprono a richiesta, come nel mockup. */
const IN_VISTA = 2;

/** Elenco di "Idee recenti" [RF-33, D56]: per richiesta, le idee non salvate (prima quelle con la ricetta pronta). */
export function ElencoRecenti({ richieste: tutte, adesso }: { richieste: RichiestaIdee[]; adesso: Date }) {
  const richieste = tutte.map((r) => ({ r, voci: vociRecenti(r) })).filter((x) => x.voci.length > 0);

  if (!richieste.length)
    return (
      <p className="rounded-2xl border border-dashed border-input p-6 text-center text-base text-muted-foreground">
        Nessuna idea negli ultimi 7 giorni. Chiedile da{" "}
        <Link href="/cosa-cucino" className="font-semibold text-primary">
          «Cosa cucino?»
        </Link>
        .
      </p>
    );

  return (
    <div className="flex flex-col gap-6">
      {richieste.map(({ r, voci }) => {
        const scadenza = avvisoScadenza(r.creataIl, adesso);
        const altre = voci.slice(IN_VISTA);
        return (
          <section key={r.id} aria-labelledby={`richiesta-${r.id}`} className="flex flex-col gap-2">
            <h2 id={`richiesta-${r.id}`} className="font-sans text-sm font-semibold text-muted-foreground">
              {etichettaGiorno(r.creataIl, adesso)} · {descriviRichiesta(r.parametri)}
            </h2>
            <ul className="flex flex-col overflow-hidden rounded-[14px] border bg-card">
              {voci.slice(0, IN_VISTA).map((v, i) => (
                <Voce key={v.indice} id={r.id} v={v} ultima={i === Math.min(voci.length, IN_VISTA) - 1 && !altre.length} />
              ))}
              {altre.length > 0 && (
                <li>
                  <details className="group">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center px-3.5 font-heading text-[17px] group-open:hidden hover:text-primary [&::-webkit-details-marker]:hidden">
                      … e {altre.length === 1 ? "un'altra idea" : `altre ${altre.length} idee`}
                    </summary>
                    <ul>
                      {altre.map((v, i) => (
                        <Voce key={v.indice} id={r.id} v={v} ultima={i === altre.length - 1} />
                      ))}
                    </ul>
                  </details>
                </li>
              )}
            </ul>
            {scadenza && <p className="text-[13px] text-muted-foreground">{scadenza}</p>}
          </section>
        );
      })}
    </div>
  );
}

function Voce({ id, v, ultima }: { id: number; v: VoceRecente; ultima: boolean }) {
  return (
    <li className={cn(!ultima && "border-b border-dashed border-input")}>
      <Link href={`/idee/${id}/${v.indice}?da=recenti`} className="flex items-center gap-2.5 px-3.5 py-3 hover:text-primary">
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="font-heading text-[17px] leading-snug">{v.idea.titolo}</span>
          <span className="text-[13px] text-muted-foreground">{[NOMI_PORTATE[v.idea.portata], formattaMinuti(v.idea.tempoTotaleMin)].join(" · ")}</span>
        </span>
        {v.pronta && <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">ricetta pronta</span>}
      </Link>
    </li>
  );
}
