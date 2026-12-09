"use client";

import { useState, useSyncExternalStore } from "react";
import type { Proprieta4 } from "@/domain/gestione-ingredienti";
import type { Restrizione } from "@/domain/ricerca";
import type { Ricetta } from "@/domain/ricetta";
import { spunteValide } from "@/domain/cucina";
import { ModalitaCucina, statoLocale, type Salvataggio } from "./modalita-cucina";

const nessunAbbonamento = () => () => {};

/**
 * Modalità cucina di una ricetta generata e non salvata [D97]: spunte e persone su questo dispositivo,
 * senza "In corso oggi". Monta solo nel browser, perché lo stato iniziale viene dalla memoria locale.
 */
export function CucinaLocale({
  chiave,
  uscita,
  ricetta,
  proprietaRighe,
  persone,
  restrizioni,
}: {
  chiave: string;
  uscita: string;
  ricetta: Ricetta;
  proprietaRighe: Proprieta4[];
  /** Persone scelte nella pagina della ricetta, se indicate. */
  persone: number | null;
  restrizioni: Restrizione[];
}) {
  const nelBrowser = useSyncExternalStore(nessunAbbonamento, () => true, () => false);
  if (!nelBrowser) return <div className="min-h-dvh animate-pulse bg-muted/40" aria-busy="true" />;
  return <Locale chiave={chiave} uscita={uscita} ricetta={ricetta} proprietaRighe={proprietaRighe} persone={persone} restrizioni={restrizioni} />;
}

function Locale({ chiave, uscita, ricetta: r, proprietaRighe, persone, restrizioni }: Parameters<typeof CucinaLocale>[0]) {
  const [salvataggio] = useState<Salvataggio>(() => ({ tipo: "locale", chiave }));
  const [iniziale] = useState(() => {
    const s = statoLocale(chiave);
    return {
      persone: persone ?? s?.persone ?? r.porzioni,
      ingredientiSpuntati: spunteValide(s?.ingredientiSpuntati ?? [], r.ingredienti.length),
      passaggiSpuntati: spunteValide(s?.passaggiSpuntati ?? [], r.passaggi.length),
    };
  });
  return <ModalitaCucina salvataggio={salvataggio} uscita={uscita} ricetta={r} proprietaRighe={proprietaRighe} iniziale={iniziale} restrizioni={restrizioni} />;
}
