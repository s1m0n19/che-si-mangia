/**
 * Regola "un solo account" [D50]: è ammesso solo l'indirizzo configurato
 * in ALLOWED_EMAIL, confrontato senza badare a maiuscole e spazi.
 * Senza indirizzo configurato non entra nessuno.
 */
export function emailAutorizzata(
  email: string | null | undefined,
  consentita: string | null | undefined,
): boolean {
  const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();
  const attesa = norm(consentita);
  return attesa !== "" && norm(email) === attesa;
}
