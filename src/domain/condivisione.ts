/**
 * Invio di una ricetta come testo [RF-74, D41]: per le persone scelte, con le dosi ricalcolate
 * (anche quelle scritte nei passaggi, D100). Logica pura, con test.
 */
import { formattaPersone, formattaQuantita, NOMI_PORTATE } from "./formato";
import { passaggiPerPersone } from "./passaggi";
import { righePerPersone } from "./porzioni";
import type { Ricetta } from "./ricetta";

export const FIRMA = "Da «Che si mangia?»";

export function testoRicetta(r: Ricetta, persone: number): string {
  const totale = (r.tempoPreparazioneMin ?? 0) + (r.tempoCotturaMin ?? 0);
  const dati = [`Per ${formattaPersone(persone)}`, NOMI_PORTATE[r.portata], totale > 0 ? `${totale} min` : null].filter(Boolean).join(" · ");

  const righe: string[] = [];
  let gruppo: string | null = null;
  for (const x of righePerPersone(r.ingredienti, r.porzioni, persone)) {
    if (x.gruppo !== gruppo && x.gruppo) righe.push(`${righe.length ? "\n" : ""}${x.gruppo}`);
    gruppo = x.gruppo;
    const quantita = formattaQuantita(x);
    const nome = x.nota ? `${x.ingrediente}, ${x.nota}` : x.ingrediente;
    // "q.b.", "a piacere" e simili suonano meglio dopo il nome: "sale q.b.".
    const riga = x.quantitaTesto !== null ? `${nome} ${quantita}` : `${quantita} ${nome}`;
    righe.push(`- ${riga}${x.facoltativo ? " (facoltativo)" : ""}`);
  }

  const passaggi = passaggiPerPersone(r.passaggi, r.ingredienti, r.porzioni, persone).passaggi.map((p, i) => `${i + 1}. ${p.map((x) => x.testo).join("")}`);

  return [r.titolo, dati, "", "Ingredienti", ...righe, "", "Passaggi", ...passaggi, ...(r.note ? ["", "Note", r.note] : []), "", FIRMA].join("\n");
}
