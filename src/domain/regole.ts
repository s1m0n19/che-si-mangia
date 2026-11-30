/**
 * Regole di contenuto su ricette, idee e varianti (SPEC §8, D58, D67, D82–D85).
 * Restituiscono l'elenco dei problemi trovati: vuoto = valido.
 * Usate dal modulo ai/ per decidere se ritentare una risposta.
 */
import type { Idee, Ricetta, RicettaStrutturata, RigaIngrediente, Variante } from "./ricetta";

const vuoto = (s: string | null | undefined) => (s ?? "").trim() === "";

function problemiRiga(r: RigaIngrediente, n: number): string[] {
  const p: string[] = [];
  const dove = `ingrediente ${n} (${r.ingrediente || "senza nome"})`;
  if (vuoto(r.ingrediente)) p.push(`${dove}: nome mancante`);

  const numerica = r.quantita !== null || r.unita !== null;
  const testuale = !vuoto(r.quantitaTesto);
  if (numerica && testuale) p.push(`${dove}: quantità sia numerica sia a testo`);
  else if (!numerica && !testuale) p.push(`${dove}: quantità mancante`);
  else if (numerica) {
    if (r.quantita === null || r.unita === null) p.push(`${dove}: quantità numerica senza unità o viceversa`);
    else if (!(r.quantita > 0)) p.push(`${dove}: quantità non positiva`);
  }
  return p;
}

export function problemiRicetta(r: Ricetta): string[] {
  const p: string[] = [];
  if (vuoto(r.titolo)) p.push("titolo mancante");
  if (!(r.porzioni >= 1)) p.push("porzioni non valide (almeno 1)");
  const minutiValidi = (t: number | null) => t === null || (Number.isInteger(t) && t >= 0);
  if (!minutiValidi(r.tempoPreparazioneMin)) p.push("tempo di preparazione non valido");
  if (!minutiValidi(r.tempoCotturaMin)) p.push("tempo di cottura non valido");

  if (r.ingredienti.length === 0) p.push("nessun ingrediente");
  r.ingredienti.forEach((riga, i) => p.push(...problemiRiga(riga, i + 1)));

  // Gruppi [D83]: o tutte le righe ne hanno uno, o nessuna.
  const conGruppo = r.ingredienti.filter((riga) => !vuoto(riga.gruppo)).length;
  if (conGruppo > 0 && conGruppo < r.ingredienti.length) p.push("gruppi assegnati solo ad alcuni ingredienti");

  if (r.passaggi.length === 0) p.push("nessun passaggio");
  r.passaggi.forEach((testo, i) => {
    if (vuoto(testo)) p.push(`passaggio ${i + 1} vuoto`);
  });
  return p;
}

export function problemiStrutturata(s: RicettaStrutturata): string[] {
  const p = problemiRicetta(s.ricetta);
  const classificati = new Set(s.classificazione.map((c) => c.ingrediente.trim().toLowerCase()));
  for (const riga of s.ricetta.ingredienti) {
    const nome = riga.ingrediente.trim().toLowerCase();
    if (nome && !classificati.has(nome)) p.push(`ingrediente non classificato: ${riga.ingrediente}`);
  }
  return p;
}

export function problemiIdee(i: Idee): string[] {
  const p: string[] = [];
  if (i.idee.length < 3 || i.idee.length > 4) p.push(`servono 3 o 4 idee, ricevute ${i.idee.length}`);
  i.idee.forEach((idea, n) => {
    if (vuoto(idea.titolo)) p.push(`idea ${n + 1}: titolo mancante`);
    if (vuoto(idea.descrizione)) p.push(`idea ${n + 1}: descrizione mancante`);
    if (!(idea.tempoTotaleMin > 0)) p.push(`idea ${n + 1}: tempo non valido`);
  });
  return p;
}

export function problemiVariante(v: Variante): string[] {
  const p = problemiRicetta(v.ricetta);
  if (vuoto(v.modifiche)) p.push("sintesi delle modifiche mancante");
  return p;
}
