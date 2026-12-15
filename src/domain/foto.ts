/**
 * "Da foto o screenshot" (fase 9): limiti delle immagini. Si riducono nel browser (lato lungo
 * 1600 px, JPEG) e arrivano insieme a un route handler; il server ricontrolla tutto. Logica pura.
 */
export const MASSIMO_IMMAGINI = 5;
/** Lato lungo dopo la riduzione nel browser: abbastanza per leggere una pagina di libro. */
export const LATO_MASSIMO_PX = 1600;
export const BYTE_MASSIMI_IMMAGINE = 1_500_000;
/** Sotto il limite di Vercel (4,5 MB) per il corpo della richiesta. */
export const BYTE_MASSIMI_TOTALI = 4_000_000;
export const TIPI_IMMAGINE = ["image/jpeg", "image/png", "image/webp"] as const;
export type TipoImmagine = (typeof TIPI_IMMAGINE)[number];

/** Problemi delle immagini ricevute; elenco vuoto = si può procedere. */
export function problemiImmagini(immagini: { tipo: string; byte: number }[]): string[] {
  if (immagini.length === 0) return ["Aggiungi almeno una foto o uno screenshot."];
  if (immagini.length > MASSIMO_IMMAGINI) return [`Al massimo ${MASSIMO_IMMAGINI} immagini per ricetta.`];
  const p: string[] = [];
  immagini.forEach((i, n) => {
    if (!(TIPI_IMMAGINE as readonly string[]).includes(i.tipo)) p.push(`L'immagine ${n + 1} non è in un formato supportato (JPEG, PNG o WebP).`);
    if (i.byte > BYTE_MASSIMI_IMMAGINE) p.push(`L'immagine ${n + 1} è troppo grande.`);
  });
  if (immagini.reduce((s, i) => s + i.byte, 0) > BYTE_MASSIMI_TOTALI) p.push("Le immagini insieme sono troppo grandi: togline una.");
  return p;
}

/** Dimensioni ridotte mantenendo le proporzioni (mai ingrandite). */
export function dimensioniRidotte(larghezza: number, altezza: number, lato = LATO_MASSIMO_PX): { larghezza: number; altezza: number } {
  const scala = Math.min(1, lato / Math.max(larghezza, altezza));
  return { larghezza: Math.round(larghezza * scala), altezza: Math.round(altezza * scala) };
}
