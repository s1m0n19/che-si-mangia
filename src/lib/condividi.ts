/**
 * Condivisione di un testo [RF-74]: condivisione del dispositivo se c'è, altrimenti appunti.
 * Solo nel browser.
 */
export type EsitoCondivisione = "condiviso" | "copiato" | "annullato" | "errore";

export async function condividiTesto(titolo: string, testo: string): Promise<EsitoCondivisione> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: titolo, text: testo });
      return "condiviso";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "annullato";
    }
  }
  try {
    await navigator.clipboard.writeText(testo);
    return "copiato";
  } catch {
    return "errore";
  }
}
