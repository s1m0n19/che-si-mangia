/**
 * Export schema.org/Recipe [RF-71, ARCHITETTURA §5.3]: per altre app di ricette; non serve per il ripristino.
 */
import { richiediSessione } from "@/auth/sessione";
import { nomeFileExport, versoSchemaOrg } from "@/domain/esportazione";
import { leggiDatiExport } from "@/export/leggi";

export async function GET() {
  await richiediSessione();
  const adesso = new Date();
  const jsonLd = versoSchemaOrg(await leggiDatiExport());
  return new Response(JSON.stringify(jsonLd, null, 2), {
    headers: {
      "Content-Type": "application/ld+json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nomeFileExport(adesso, "schema-org")}"`,
      "Cache-Control": "no-store",
    },
  });
}
