import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Scarica } from "./scarica";

/** Sezione "Copia di sicurezza": data dell'ultima copia (in evidenza se vecchia) e i due scaricamenti. */
export function SezioneCopia({ ultima, vecchia, ricette, nomeFile }: { ultima: string; vecchia: boolean; ricette: number; nomeFile: string }) {
  return (
    <section aria-labelledby="copia" className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <h2 id="copia" className="text-[21px] font-medium">
        Copia di sicurezza
      </h2>
      <p className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-sm", vecchia ? "bg-primary/12 font-semibold text-primary" : "bg-secondary text-muted-foreground")}>
        <Clock aria-hidden className="size-4.5 shrink-0" />
        {ultima}
      </p>
      <Scarica href="/api/export" principale>
        Scarica la copia completa
      </Scarica>
      <p className="-mt-1 text-[13px] leading-snug text-muted-foreground">
        {ricette === 1 ? "1 ricetta" : `${ricette} ricette`}, ingredienti con famiglie e proprietà, tag, base fissa e impostazioni, in un file che puoi ripristinare ({nomeFile}).
      </p>
      <Scarica href="/api/export/schema-org">Scarica in formato schema.org</Scarica>
      <p className="-mt-1 text-[13px] leading-snug text-muted-foreground">Per altre app di ricette. Non contiene famiglie e proprietà degli ingredienti: non si può usare per il ripristino.</p>
    </section>
  );
}

