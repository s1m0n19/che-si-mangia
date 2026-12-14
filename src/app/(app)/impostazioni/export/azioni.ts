"use server";
/** Anteprima del ripristino: com'è l'archivio adesso (conteggi e ricette), da confrontare con il file. */
import { richiediSessione } from "@/auth/sessione";
import { archivioAttuale } from "@/export/ripristina";

export async function archivioAttualeAzione() {
  await richiediSessione();
  return archivioAttuale();
}
