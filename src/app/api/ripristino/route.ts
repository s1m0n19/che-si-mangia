/**
 * Ripristino da file [RF-72, CA-15, ARCHITETTURA §5.2]. Route handler e non azione server: il file
 * può superare il limite di 1 MB delle azioni. Convalida completa prima di toccare i dati.
 */
import { revalidatePath } from "next/cache";
import { richiediSessione } from "@/auth/sessione";
import { leggiFileExport, riepilogo } from "@/domain/esportazione";
import { ripristinaArchivio } from "@/export/ripristina";

/** Oltre il limite di Vercel (4,5 MB) la richiesta non arriverebbe comunque. */
const MASSIMO_BYTE = 4_000_000;

export async function POST(request: Request) {
  await richiediSessione();
  const testo = await request.text();
  if (testo.length > MASSIMO_BYTE) return Response.json({ ok: false, problemi: ["Il file è troppo grande (oltre 4 MB)."] }, { status: 413 });
  let contenuto: unknown;
  try {
    contenuto = JSON.parse(testo);
  } catch {
    return Response.json({ ok: false, problemi: ["Il file non è un JSON valido."] }, { status: 400 });
  }
  const esito = leggiFileExport(contenuto);
  if (!esito.ok) return Response.json({ ok: false, problemi: esito.problemi }, { status: 400 });
  try {
    await ripristinaArchivio(esito.file.dati);
  } catch (e) {
    console.error("Ripristino non riuscito", e);
    return Response.json({ ok: false, problemi: ["Il ripristino non è riuscito: l'archivio è rimasto com'era."] }, { status: 500 });
  }
  revalidatePath("/", "layout");
  return Response.json({ ok: true, riepilogo: riepilogo(esito.file.dati) });
}
