import type { Metadata } from "next";
import { Esci } from "@/components/esci";
import { Segnaposto } from "@/components/segnaposto";

export const metadata: Metadata = { title: "Impostazioni · Che si mangia?" };

export default function ImpostazioniPage() {
  return (
    <div className="flex flex-col gap-8">
      <Segnaposto
        titolo="Impostazioni"
        descrizione="Base fissa, restrizioni, preferenze ed esportazione dei dati."
        fase="fase 2"
      />
      <Esci />
    </div>
  );
}
