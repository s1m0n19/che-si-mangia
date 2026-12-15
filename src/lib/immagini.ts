/**
 * Riduzione delle immagini nel browser prima dell'invio (fase 9): lato lungo 1600 px, JPEG.
 * Così cinque foto del telefono stanno sotto il limite della richiesta e l'IA costa meno.
 */
import { BYTE_MASSIMI_IMMAGINE, dimensioniRidotte } from "@/domain/foto";

function comeBlob(canvas: HTMLCanvasElement, qualita: number): Promise<Blob | null> {
  return new Promise((risolvi) => canvas.toBlob(risolvi, "image/jpeg", qualita));
}

/** JPEG ridotto, o null se il browser non riesce a leggere il file (es. un formato non supportato). */
export async function riduciImmagine(file: Blob): Promise<Blob | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
  const { larghezza, altezza } = dimensioniRidotte(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = larghezza;
  canvas.height = altezza;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#fff"; // gli screenshot PNG con trasparenza diventano leggibili su bianco
  ctx.fillRect(0, 0, larghezza, altezza);
  ctx.drawImage(bitmap, 0, 0, larghezza, altezza);
  bitmap.close();
  for (const qualita of [0.85, 0.7, 0.55]) {
    const blob = await comeBlob(canvas, qualita);
    if (blob && blob.size <= BYTE_MASSIMI_IMMAGINE) return blob;
  }
  return null;
}
