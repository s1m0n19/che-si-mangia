"use client";

import { useEffect } from "react";
import { segnaApertaAzione } from "@/app/(app)/ricette/azioni";

/**
 * Registra l'apertura della scheda (per "Aperte di recente", fase 4).
 * Sta in un effetto, così il prefetch dei link non conta come apertura.
 */
export function SegnaAperta({ id }: { id: number }) {
  useEffect(() => {
    segnaApertaAzione(id).catch(() => {});
  }, [id]);
  return null;
}
