"use client";

import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { archivioAttualeAzione } from "@/app/(app)/impostazioni/export/azioni";
import { Foglio } from "@/components/foglio";
import { leggiFileExport, nomeFileExport, ricetteCheSpariscono, riepilogo, type FileExport } from "@/domain/esportazione";

type Attuale = Awaited<ReturnType<typeof archivioAttualeAzione>>;

type Stato =
  | { fase: "scelta"; problemi: string[] | null; fatto: string | null }
  | { fase: "anteprima" | "in-corso"; nome: string; testo: string; file: FileExport; attuale: Attuale; errore: string | null };

const dataFile = (iso: string) => new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

/** Scarica la copia dei dati attuali prima di sovrascriverli; restituisce false se non è riuscito. */
async function scaricaCopiaAttuale(): Promise<boolean> {
  const r = await fetch("/api/export", { cache: "no-store" });
  if (!r.ok || !r.headers.get("Content-Type")?.includes("application/json")) return false;
  const nome = /filename="([^"]+)"/.exec(r.headers.get("Content-Disposition") ?? "")?.[1] ?? nomeFileExport(new Date());
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

/**
 * Ripristino da file [RF-72, CA-15]: il file si legge e si convalida nel browser, l'anteprima confronta
 * con l'archivio attuale; confermando si scarica prima una copia dei dati attuali, poi si sostituisce tutto.
 */
export function Ripristino() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [stato, setStato] = useState<Stato>({ fase: "scelta", problemi: null, fatto: null });

  async function scegli(f: File | undefined) {
    if (input.current) input.current.value = "";
    if (!f) return;
    let contenuto: unknown;
    const testo = await f.text();
    try {
      contenuto = JSON.parse(testo);
    } catch {
      return setStato({ fase: "scelta", problemi: ["Il file non è un JSON valido: scegli una copia completa di «Che si mangia?»."], fatto: null });
    }
    const esito = leggiFileExport(contenuto);
    if (!esito.ok) return setStato({ fase: "scelta", problemi: esito.problemi, fatto: null });
    try {
      const attuale = await archivioAttualeAzione();
      setStato({ fase: "anteprima", nome: f.name, testo, file: esito.file, attuale, errore: null });
    } catch {
      setStato({ fase: "scelta", problemi: ["Non riesco a leggere l'archivio attuale: controlla la connessione e riprova."], fatto: null });
    }
  }

  async function conferma() {
    if (stato.fase !== "anteprima") return;
    setStato({ ...stato, fase: "in-corso", errore: null });
    const copia = await scaricaCopiaAttuale().catch(() => false);
    if (!copia) return setStato({ ...stato, errore: "Non riesco a scaricare la copia dei dati attuali: ripristino annullato, non è cambiato niente." });
    try {
      const r = await fetch("/api/ripristino", { method: "POST", headers: { "Content-Type": "application/json" }, body: stato.testo });
      const esito = (await r.json()) as { ok: true; riepilogo: { ricette: number } } | { ok: false; problemi: string[] };
      if (!esito.ok) return setStato({ ...stato, errore: esito.problemi.join(" ") });
      setStato({ fase: "scelta", problemi: null, fatto: `Archivio ripristinato: ${esito.riepilogo.ricette === 1 ? "1 ricetta" : `${esito.riepilogo.ricette} ricette`} dalla copia del ${dataFile(stato.file.esportatoIl)}.` });
      router.refresh();
    } catch {
      setStato({ ...stato, errore: "Il ripristino non è riuscito (connessione?): l'archivio è rimasto com'era." });
    }
  }

  return (
    <section aria-labelledby="ripristino" className="flex flex-col gap-2.5">
      <h2 id="ripristino" className="text-[21px] font-medium">
        Ripristina da un file
      </h2>
      <p className="text-[15px] leading-snug text-muted-foreground">
        Sostituisce tutto l&apos;archivio con il contenuto di una copia completa. Prima ti mostro cosa contiene il file e scarico una copia dei dati attuali.
      </p>
      <input ref={input} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => scegli(e.target.files?.[0])} />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="flex min-h-12 items-center gap-2 self-start rounded-full border-[1.5px] border-input bg-background px-5 font-semibold hover:bg-secondary"
      >
        <Upload aria-hidden className="size-4.5" />
        Scegli il file…
      </button>
      {stato.fase === "scelta" && stato.problemi && (
        <div role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
          <p className="font-semibold">Questo file non si può ripristinare.</p>
          <ul className="mt-1 list-disc pl-5">
            {stato.problemi.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      {stato.fase === "scelta" && stato.fatto && (
        <p role="status" className="rounded-xl bg-secondary px-3.5 py-3 text-sm font-semibold">
          {stato.fatto}
        </p>
      )}
      {stato.fase !== "scelta" && <AnteprimaRipristino stato={stato} onAnnulla={() => setStato({ fase: "scelta", problemi: null, fatto: null })} onConferma={conferma} />}
    </section>
  );
}

export function AnteprimaRipristino({ stato, onAnnulla, onConferma }: { stato: Extract<Stato, { fase: "anteprima" | "in-corso" }>; onAnnulla: () => void; onConferma: () => void }) {
  const nelFile = riepilogo(stato.file.dati);
  const spariscono = ricetteCheSpariscono(stato.file.dati, stato.attuale.ricette);
  const inCorso = stato.fase === "in-corso";
  const righe = [
    ["Ricette", nelFile.ricette, stato.attuale.ricette.length],
    ["Ingredienti", nelFile.varianti, stato.attuale.varianti],
    ["Tag", nelFile.tag, stato.attuale.tag],
    ["Base fissa", nelFile.baseFissa, stato.attuale.baseFissa],
  ] as const;
  const mostrate = spariscono.slice(0, 8);

  return (
    <Foglio sopra="Ripristino" titolo="Sostituire l'archivio con questo file?" descrizione={`${stato.nome} · copia del ${dataFile(stato.file.esportatoIl)}`} onChiudi={() => !inCorso && onAnnulla()}>
      <table className="w-full border-collapse text-[15px]">
        <thead>
          <tr className="text-[13px] text-muted-foreground">
            <th className="py-1.5 text-left font-normal">
              <span className="sr-only">Contenuto</span>
            </th>
            <th className="py-1.5 text-right font-normal">Nel file</th>
            <th className="py-1.5 text-right font-normal">Ora</th>
          </tr>
        </thead>
        <tbody>
          {righe.map(([nome, file, ora]) => (
            <tr key={nome} className="border-b border-dashed border-input last:border-b-0">
              <td className="py-2">{nome}</td>
              <td className="py-2 text-right font-semibold">{file}</td>
              <td className="py-2 text-right">{ora}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {spariscono.length > 0 && (
        <p className="rounded-lg bg-primary/12 px-3 py-2.5 text-sm leading-snug text-primary">
          <strong>
            {spariscono.length === 1 ? "1 ricetta di oggi non è nel file e sparirà" : `${spariscono.length} ricette di oggi non sono nel file e spariranno`}:
          </strong>{" "}
          {mostrate.join(", ")}
          {spariscono.length > mostrate.length && ` e altre ${spariscono.length - mostrate.length}`}.
        </p>
      )}
      <p className="text-sm leading-snug text-muted-foreground">
        Confermando, prima scarico una copia dei dati attuali ({nomeFileExport(new Date())}), poi sostituisco tutto. Se qualcosa va storto, l&apos;archivio resta com&apos;è.
      </p>
      {stato.errore && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
          {stato.errore}
        </p>
      )}
      <div className="flex gap-2.5">
        <button type="button" disabled={inCorso} onClick={onAnnulla} className="min-h-13 flex-1 rounded-full border-[1.5px] border-input font-semibold disabled:opacity-50">
          Annulla
        </button>
        <button type="button" disabled={inCorso} onClick={onConferma} className="min-h-13 flex-[1.8] rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-60">
          {inCorso ? "Ripristino in corso…" : "Copia e ripristina"}
        </button>
      </div>
    </Foglio>
  );
}
