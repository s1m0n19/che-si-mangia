import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { statoTettoDelMese } from "@/ai";
import { TETTO } from "@/ai/config";
import { consumoDelMese, spesaMesiPrecedenti } from "@/ai/registro";
import { richiediSessione } from "@/auth/sessione";
import { CampoStile, CampoTetto } from "@/components/impostazioni/stile-ia";
import { leggiImpostazioni, TETTO_MASSIMO_EUR } from "@/data/impostazioni";
import { formattaEuro } from "@/domain/tetto";

export const metadata: Metadata = { title: "Stile di cucina e IA · Che si mangia?" };

const NOMI_COMPITI: Record<string, string> = {
  strutturaRicetta: "Ricette da testo e link",
  strutturaDaFoto: "Ricette da foto",
  proponiIdee: "Idee",
  generaRicetta: "Ricette generate",
  creaVariante: "Varianti",
  proponiSostituzioni: "Sostituzioni",
  classificaRicette: "Difficoltà e attrezzi",
  riconosciIngredienti: "Ingredienti a parole",
  generaElencoIngredienti: "Elenco ingredienti",
};

const nomeMese = (d: Date) => new Intl.DateTimeFormat("it-IT", { month: "long", timeZone: "Europe/Rome" }).format(d);

/** Impostazioni dell'IA [RF-61, D35, D93, D99]: stile di cucina, consumo del mese, tetto di spesa. */
export default function StileIAPage() {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/impostazioni" className="-ml-2 flex min-h-11 w-fit items-center gap-1 px-2 text-base font-semibold text-primary">
        <ChevronLeft aria-hidden className="size-5" />
        Impostazioni
      </Link>
      <h1 className="text-[32px] leading-tight font-semibold">Stile di cucina e IA</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
        <Contenuto />
      </Suspense>
    </div>
  );
}

async function Contenuto() {
  await connection();
  await richiediSessione();
  const adesso = new Date();
  const [imp, tetto, consumo, precedenti] = await Promise.all([leggiImpostazioni(), statoTettoDelMese(), consumoDelMese(adesso), spesaMesiPrecedenti(2, adesso)]);
  const euro = (usd: number) => formattaEuro(usd * TETTO.cambioEurPerUsd);
  const quota = Math.min(1, tetto.quota);

  return (
    <>
      <section aria-labelledby="stile" className="flex flex-col gap-2">
        <h2 id="stile" className="text-[21px] font-medium">
          Il tuo stile di cucina
        </h2>
        <p className="text-sm leading-snug text-muted-foreground">Lo leggo ogni volta che propongo idee o varianti. Scrivi come cucini, cosa piace in casa, cosa eviti.</p>
        <CampoStile iniziale={imp.stileCucina} />
      </section>

      <section aria-labelledby="consumo" className="flex flex-col gap-2.5 rounded-2xl border bg-card p-4">
        <h2 id="consumo" className="text-[21px] font-medium first-letter:uppercase">
          Consumo di {nomeMese(adesso)}
        </h2>
        <div className="flex items-baseline gap-2">
          <span className="font-heading text-[30px] font-semibold">{formattaEuro(tetto.spesaEur)}</span>
          <span className="text-[15px] text-muted-foreground">di {formattaEuro(tetto.tettoEur)}</span>
        </div>
        <div role="progressbar" aria-label="Consumo del mese" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(quota * 100)} className="h-2 rounded-full bg-muted">
          <div className={tetto.livello === "ok" ? "h-2 rounded-full bg-primary" : "h-2 rounded-full bg-destructive"} style={{ width: `${quota * 100}%` }} />
        </div>
        {tetto.livello !== "ok" && (
          <p role="status" className="text-sm text-foreground">
            {tetto.livello === "bloccato" ? `Tetto raggiunto: le funzioni IA tornano disponibili ${tetto.riapre}.` : "Hai superato l'80% del tetto di questo mese."}
          </p>
        )}
        {consumo.length > 0 ? (
          <ul className="mt-1 flex flex-col text-[15px]">
            {consumo.map((c, i) => (
              <li key={c.compito} className={`flex justify-between py-1.5 ${i < consumo.length - 1 ? "border-b border-dashed border-input" : ""}`}>
                <span>
                  {NOMI_COMPITI[c.compito] ?? c.compito} ({c.richieste})
                </span>
                <span>{euro(c.spesaUsd)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nessuna richiesta all&apos;IA questo mese.</p>
        )}
        <p className="text-[13px] text-muted-foreground first-letter:uppercase">
          {precedenti.map((m) => `${nomeMese(m.inizio)} ${m.spesaUsd > 0 ? euro(m.spesaUsd) : "—"}`).join(" · ")}
        </p>
        <p className="text-[13px] text-muted-foreground">Stima in euro dai costi del fornitore in dollari.</p>
      </section>

      <section aria-labelledby="tetto" className="flex flex-col gap-2">
        <h2 id="tetto" className="text-[21px] font-medium">
          Tetto di spesa mensile
        </h2>
        <p className="text-sm leading-snug text-muted-foreground">
          All&apos;80% compare un avviso; raggiunto il tetto, le funzioni IA si fermano fino al mese dopo. Il resto dell&apos;app funziona sempre.
        </p>
        <CampoTetto iniziale={imp.tettoEur} massimo={TETTO_MASSIMO_EUR} />
      </section>
    </>
  );
}
