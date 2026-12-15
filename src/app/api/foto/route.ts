/**
 * "Da foto o screenshot" (fase 9): riceve fino a 5 immagini già ridotte nel browser e restituisce la
 * ricetta da rivedere. Route handler e non azione server: il totale può superare il limite di 1 MB delle
 * azioni. Le immagini non si salvano da nessuna parte.
 */
import { richiediSessione } from "@/auth/sessione";
import { problemiImmagini, type TipoImmagine } from "@/domain/foto";
import { strutturaFoto } from "@/import/foto";
import type { EsitoStrutturazione } from "@/import/strutturazione";

/** L'IA legge le immagini in circa mezzo minuto e può ritentare una volta. */
export const maxDuration = 300;

const errore = (messaggio: string, status = 400) => Response.json({ ok: false, motivo: "dati", messaggio } satisfies EsitoStrutturazione, { status });

export async function POST(request: Request) {
  await richiediSessione();
  let dati: FormData;
  try {
    dati = await request.formData();
  } catch {
    return errore("Le immagini non sono arrivate: riprova.");
  }
  const file = dati.getAll("immagine").filter((x): x is File => x instanceof File);
  const problemi = problemiImmagini(file.map((f) => ({ tipo: f.type, byte: f.size })));
  if (problemi.length) return errore(problemi.join(" "));
  const nota = String(dati.get("nota") ?? "").slice(0, 300);
  const immagini = await Promise.all(file.map(async (f) => ({ tipo: f.type as TipoImmagine, base64: Buffer.from(await f.arrayBuffer()).toString("base64") })));
  return Response.json(await strutturaFoto(immagini, nota));
}
