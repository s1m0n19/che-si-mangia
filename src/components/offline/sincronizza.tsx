"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { salvaStatoCotturaAzione } from "@/app/(app)/ricette/azioni";
import { spuntaVoceAzione } from "@/app/(app)/spesa/azioni";
import type { SpuntaInCoda } from "@/domain/offline";
import { aggiornaCopia, inviaCoda } from "@/lib/offline";

async function invia(s: SpuntaInCoda): Promise<boolean> {
  if (s.tipo === "spesa") return (await spuntaVoceAzione({ id: s.id, spuntata: s.spuntata })).ok;
  return salvaStatoCotturaAzione(s.recipeId, { persone: s.persone, ingredientiSpuntati: s.ingredientiSpuntati, passaggiSpuntati: s.passaggiSpuntati });
}

/**
 * Lavoro in sottofondo per l'offline (fase 10): con la rete invia le spunte rimaste in coda e
 * aggiorna la copia dei dati sul dispositivo; lo rifà quando la rete torna o l'app torna in primo piano.
 */
export function Sincronizza() {
  const router = useRouter();
  useEffect(() => {
    let attivo = true;
    async function lavora() {
      const inviate = await inviaCoda(invia);
      if (inviate > 0 && attivo) router.refresh();
      await aggiornaCopia(inviate > 0);
    }
    const quandoVisibile = () => document.visibilityState === "visible" && lavora();
    // Un attimo dopo l'apertura, per non rubare la rete alla pagina.
    const t = setTimeout(lavora, 1500);
    window.addEventListener("online", lavora);
    document.addEventListener("visibilitychange", quandoVisibile);
    return () => {
      attivo = false;
      clearTimeout(t);
      window.removeEventListener("online", lavora);
      document.removeEventListener("visibilitychange", quandoVisibile);
    };
  }, [router]);
  return null;
}
