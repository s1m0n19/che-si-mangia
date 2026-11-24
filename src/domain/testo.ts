/**
 * Normalizza un nome (di ingrediente, ricetta…) per i confronti:
 * minuscole, senza accenti, spazi singoli. Base per la corrispondenza
 * degli ingredienti e dei sinonimi.
 */
export function normalizzaNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("it")
    .replace(/[’']/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
