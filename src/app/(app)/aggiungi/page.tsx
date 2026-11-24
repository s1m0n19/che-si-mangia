import type { Metadata } from "next";
import { Segnaposto } from "@/components/segnaposto";

export const metadata: Metadata = { title: "Aggiungi · Che si mangia?" };

export default function AggiungiPage() {
  return (
    <Segnaposto
      titolo="Aggiungi"
      descrizione="Nuove ricette a mano, da un testo o da un link."
      fase="fase 1"
    />
  );
}
