/**
 * Export completo [RF-70, ARCHITETTURA §5.1]: file dati reimportabile, scaricato come allegato.
 * Il proxy rimanda all'accesso senza sessione; il controllo si ripete qui come in ogni route handler.
 */
import { richiediSessione } from "@/auth/sessione";
import { creaFileExport, nomeFileExport } from "@/domain/esportazione";
import { leggiDatiExport, segnaUltimoExport } from "@/export/leggi";

export async function GET() {
  await richiediSessione();
  const adesso = new Date();
  const file = creaFileExport(await leggiDatiExport(), adesso);
  await segnaUltimoExport();
  return new Response(JSON.stringify(file, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nomeFileExport(adesso)}"`,
      "Cache-Control": "no-store",
    },
  });
}
