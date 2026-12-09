"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { generaRicettaAzione } from "@/app/(app)/idee/azioni";
import { AttesaIA } from "@/components/aggiungi/attesa-ia";
import type { TettoVisibile } from "@/components/aggiungi/inserimento-testo";
import { formattaEuro } from "@/domain/tetto";

/**
 * Generazione della ricetta di un'idea [RF-31]: parte da sola aprendo l'idea (toccarla è la richiesta
 * esplicita, RF-35), una volta sola; poi la pagina si ricarica e mostra la ricetta conservata.
 */
export function GeneraRicetta({ id, indice, tetto: tettoIniziale }: { id: number; indice: number; tetto: TettoVisibile }) {
  const router = useRouter();
  const [tetto, setTetto] = useState(tettoIniziale);
  const [errore, setErrore] = useState<string | null>(null);
  const [inAttesa, avvia] = useTransition();
  const avviata = useRef(false);
  const bloccato = tetto.livello === "bloccato";

  const genera = () =>
    avvia(async () => {
      setErrore(null);
      const esito = await generaRicettaAzione({ id, indice });
      if (esito.ok) return router.refresh();
      if (esito.tetto) setTetto(esito.tetto);
      setErrore(esito.messaggio);
    });

  useEffect(() => {
    if (avviata.current || bloccato) return;
    avviata.current = true;
    genera();
    // Solo all'apertura: i nuovi tentativi passano dal pulsante.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (bloccato)
    return (
      <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm text-muted-foreground">
        <strong className="text-foreground">Tetto di spesa IA raggiunto</strong> ({formattaEuro(tetto.spesaEur)} questo mese): la ricetta si potrà generare {tetto.riapre}.
      </p>
    );

  if (errore && !inAttesa)
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errore}
        </p>
        <button type="button" onClick={genera} className="min-h-12 self-start rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground">
          Riprova
        </button>
      </div>
    );

  return <AttesaIA tappe={["Idea scelta", "Scrivo dosi e passaggi", "Controllo che torni tutto"]} annulla={{ href: "/cosa-cucino", testo: "Torna alle idee" }} />;
}
