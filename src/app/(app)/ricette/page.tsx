import type { Metadata } from "next";
import { Segnaposto } from "@/components/segnaposto";

export const metadata: Metadata = { title: "Ricette · Che si mangia?" };

export default function RicettePage() {
  return (
    <Segnaposto
      titolo="Ricette"
      descrizione="Il tuo archivio di ricette, da sfogliare e cercare."
      fase="fase 1"
    />
  );
}
