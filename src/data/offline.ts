/**
 * Copia dei dati per la consultazione offline (fase 10): tutte le ricette, la copia della ricerca,
 * la lista della spesa e lo stato di cottura di oggi, in un solo JSON. Solo lato server.
 */
import "server-only";
import { giornoDi } from "@/domain/cucina";
import { VERSIONE_COPIA, type CopiaOffline } from "@/domain/offline";
import { statiDiOggi } from "./cucina";
import { datiRicerca } from "./ricerca";
import { elencoRicette, tutteLeRicette } from "./ricette";
import { leggiLista } from "./spesa";

export async function copiaOffline(): Promise<CopiaOffline> {
  const adesso = new Date();
  const [ricette, archivio, ricerca, spesa, cottura] = await Promise.all([tutteLeRicette(), elencoRicette(), datiRicerca(), leggiLista(), statiDiOggi()]);
  return {
    versione: VERSIONE_COPIA,
    aggiornataIl: adesso.toISOString(),
    giorno: giornoDi(adesso),
    ricette: ricette.map((r) => ({ id: r.id, preferito: r.preferito, ricetta: r.ricetta, proprietaRighe: r.proprietaRighe })),
    archivio,
    ricerca,
    spesa,
    cottura,
  };
}
