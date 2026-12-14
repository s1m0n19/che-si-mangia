import { connection } from "next/server";
import { richiediSessione } from "@/auth/sessione";
import { copiaDaRifare, testoPromemoria } from "@/domain/esportazione";
import { statoCopia } from "@/export/leggi";
import { PromemoriaCopia } from "./promemoria";

/** Promemoria nella home, solo se l'ultima copia ha più di 30 giorni (o non c'è, con ricette in archivio). */
export async function Promemoria() {
  await connection();
  await richiediSessione();
  const { ultimoExportIl, ricette, nuove } = await statoCopia();
  if (!copiaDaRifare(ultimoExportIl, new Date(), ricette)) return null;
  return <PromemoriaCopia testo={testoPromemoria(ultimoExportIl, nuove)} />;
}
