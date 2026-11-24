import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./server";

/**
 * Restituisce la sessione valida o rimanda alla pagina di accesso.
 * Il proxy protegge già le pagine; questa funzione va chiamata comunque
 * in ogni azione server e route handler che legge o scrive dati.
 */
export async function richiediSessione() {
  const sessione = await auth.api.getSession({ headers: await headers() });
  if (!sessione) redirect("/accesso");
  return sessione;
}
