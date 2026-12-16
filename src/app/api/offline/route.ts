/**
 * Copia dei dati per l'uso senza rete (fase 10): il browser la scarica in sottofondo e la tiene nella
 * Cache Storage del dispositivo; il service worker non la mette in cache da solo.
 */
import { richiediSessione } from "@/auth/sessione";
import { copiaOffline } from "@/data/offline";

export async function GET() {
  await richiediSessione();
  return Response.json(await copiaOffline(), { headers: { "Cache-Control": "no-store" } });
}
