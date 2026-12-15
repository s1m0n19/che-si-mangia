"use client";

import { Camera, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Revisione } from "@/components/revisione/revisione";
import { MASSIMO_IMMAGINI } from "@/domain/foto";
import type { ElencoPerRevisione } from "@/domain/suggerimenti";
import type { EsitoStrutturazione } from "@/import/strutturazione";
import { riduciImmagine } from "@/lib/immagini";
import { AttesaIA } from "./attesa-ia";
import { Intestazione, type TettoVisibile } from "./inserimento-testo";

interface Scelta {
  chiave: number;
  file: File;
  anteprima: string;
}

let contatore = 0;

/** Riga del costo per le foto: 2–5 centesimi (più di testo e link) [D93]. */
function CostoFoto({ tetto }: { tetto: TettoVisibile }) {
  const euro = (n: number) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(n);
  if (tetto.livello === "bloccato")
    return (
      <p role="status" className="rounded-xl bg-secondary px-3.5 py-3 text-sm text-muted-foreground">
        <strong className="text-foreground">Tetto di spesa IA raggiunto</strong> ({euro(tetto.spesaEur)} questo mese): torna disponibile {tetto.riapre}. Intanto puoi{" "}
        <Link href="/aggiungi/manuale" className="font-semibold text-primary">
          compilare a mano
        </Link>
        .
      </p>
    );
  return (
    <p className="text-[13px] leading-snug text-muted-foreground">
      Costa 2–5 centesimi · questo mese {euro(tetto.spesaEur)} di {euro(tetto.tettoEur)}. Le foto non vengono conservate: servono solo a leggere la ricetta.
    </p>
  );
}

/**
 * "Da foto o screenshot" (fase 9, D96): fino a 5 immagini della stessa ricetta (fotocamera, galleria
 * o incolla), ridotte nel browser, lette insieme dall'IA; poi la revisione precompilata. Nulla si salva
 * senza conferma e le immagini non restano da nessuna parte.
 */
export function InserimentoFoto({ elenco, tagUsati, tetto }: { elenco: ElencoPerRevisione; tagUsati: { nome: string; ricette: number }[]; tetto: TettoVisibile }) {
  const [scelte, setScelte] = useState<Scelta[]>([]);
  const [nota, setNota] = useState("");
  const [fase, setFase] = useState<"scelta" | "attesa">("scelta");
  const [esito, setEsito] = useState<EsitoStrutturazione | null>(null);
  const [avviso, setAvviso] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const correnti = useRef(scelte);

  useEffect(() => {
    correnti.current = scelte;
  }, [scelte]);

  // Le anteprime occupano memoria finché non si liberano.
  useEffect(() => () => correnti.current.forEach((s) => URL.revokeObjectURL(s.anteprima)), []);

  function aggiungi(file: File[]) {
    const immagini = file.filter((f) => f.type.startsWith("image/"));
    if (!immagini.length) return;
    setScelte((attuali) => {
      const posto = MASSIMO_IMMAGINI - attuali.length;
      if (immagini.length > posto) setAvviso(`Al massimo ${MASSIMO_IMMAGINI} immagini: ho tenuto le prime.`);
      return [...attuali, ...immagini.slice(0, Math.max(0, posto)).map((f) => ({ chiave: ++contatore, file: f, anteprima: URL.createObjectURL(f) }))];
    });
  }

  // Su computer si può incollare un'immagine copiata (es. uno screenshot).
  useEffect(() => {
    if (fase !== "scelta" || esito?.ok) return;
    const incolla = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])];
      if (file.some((f) => f.type.startsWith("image/"))) {
        e.preventDefault();
        aggiungi(file);
      }
    };
    window.addEventListener("paste", incolla);
    return () => window.removeEventListener("paste", incolla);
  }, [fase, esito]);

  function togli(chiave: number) {
    setScelte((attuali) => {
      const s = attuali.find((x) => x.chiave === chiave);
      if (s) URL.revokeObjectURL(s.anteprima);
      return attuali.filter((x) => x.chiave !== chiave);
    });
  }

  async function leggi() {
    setAvviso(null);
    setFase("attesa");
    const dati = new FormData();
    for (const [i, s] of scelte.entries()) {
      const ridotta = await riduciImmagine(s.file);
      if (!ridotta) {
        setFase("scelta");
        return setEsito({ ok: false, motivo: "dati", messaggio: `Non riesco a leggere l'immagine ${i + 1}: prova a scegliere un JPEG o uno screenshot normale.` });
      }
      dati.append("immagine", ridotta, `foto-${i + 1}.jpg`);
    }
    dati.append("nota", nota);
    const r = await fetch("/api/foto", { method: "POST", body: dati })
      .then((x) => x.json() as Promise<EsitoStrutturazione>)
      .catch((): EsitoStrutturazione => ({ ok: false, motivo: "non_disponibile", messaggio: "La richiesta non è arrivata al server. Controlla la connessione e riprova." }));
    setEsito(r);
    setFase("scelta");
  }

  if (esito?.ok)
    return (
      <Revisione
        iniziale={esito.ricetta}
        modo={{ tipo: "nuova", origine: "manuale", linkOrigine: null, ricettaDiPartenzaId: null }}
        elenco={elenco}
        tagUsati={tagUsati}
        indietro="/aggiungi"
        proposte={esito.proposte}
        avviso="Preparata dall'IA dalle tue foto: controlla quantità e ingredienti prima di salvare, soprattutto se qualcosa era poco leggibile."
      />
    );

  return (
    <div className="flex min-h-dvh flex-col">
      <Intestazione titolo="Da foto o screenshot" />
      {fase === "attesa" ? (
        <AttesaIA tappe={["Foto ridotte e inviate", "Leggo ingredienti, quantità e passaggi", "Preparo la revisione"]} />
      ) : (
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            Fino a {MASSIMO_IMMAGINI} immagini della stessa ricetta: pagine di un libro, una scheda scritta a mano, gli screenshot di un post o di un reel. Le leggo insieme e ti preparo la
            revisione.
          </p>
          <ul className="flex flex-wrap gap-2.5" aria-label="Immagini scelte">
            {scelte.map((s, i) => (
              <li key={s.chiave} className="relative h-32.5 w-25 overflow-hidden rounded-xl border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element -- anteprima locale (blob:), non serve l'ottimizzazione di next/image */}
                <img src={s.anteprima} alt={`Immagine ${i + 1}`} className="size-full object-cover" />
                <button
                  type="button"
                  aria-label={`Togli l'immagine ${i + 1}`}
                  onClick={() => togli(s.chiave)}
                  className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-foreground/70 text-background"
                >
                  <X aria-hidden className="size-4" strokeWidth={2.6} />
                </button>
              </li>
            ))}
            {scelte.length < MASSIMO_IMMAGINI && (
              <li>
                <button
                  type="button"
                  onClick={() => input.current?.click()}
                  className="flex h-32.5 w-25 flex-col items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-input bg-background text-sm font-semibold text-primary hover:border-primary"
                >
                  <Camera aria-hidden className="size-6.5" strokeWidth={1.7} />
                  Aggiungi
                </button>
              </li>
            )}
          </ul>
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              aggiungi([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
          <p className="-mt-2 text-[13px] text-muted-foreground">
            {scelte.length} di {MASSIMO_IMMAGINI} · «Aggiungi» apre fotocamera o galleria; su computer puoi anche incollare un&apos;immagine.
          </p>
          {avviso && <p className="text-sm text-muted-foreground">{avviso}</p>}
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-muted-foreground">
            Una nota per l&apos;IA (facoltativa)
            <input
              value={nota}
              maxLength={300}
              onChange={(e) => setNota(e.target.value)}
              placeholder="es. la ricetta è quella in basso a destra"
              className="min-h-12 rounded-xl border-[1.5px] border-input bg-background px-3 text-base font-normal text-foreground focus-visible:border-primary focus-visible:outline-none"
            />
          </label>
          {esito && !esito.ok && (
            <div role="alert" className="flex flex-col gap-2.5 rounded-2xl border border-destructive/40 bg-destructive/10 p-3.5">
              <p className="text-[15px] leading-snug">{esito.messaggio}</p>
              <Link href="/aggiungi/manuale" className="w-fit text-[15px] font-semibold text-primary">
                Compila a mano
              </Link>
            </div>
          )}
          <button
            type="button"
            disabled={tetto.livello === "bloccato" || scelte.length === 0}
            onClick={leggi}
            className="flex min-h-13.5 items-center justify-center gap-2 rounded-full bg-primary text-[17px] font-semibold text-primary-foreground disabled:opacity-50"
          >
            <Sparkles aria-hidden className="size-4.5" />
            {esito && !esito.ok ? "Riprova" : "Leggi le foto"}
          </button>
          <CostoFoto tetto={tetto} />
        </main>
      )}
    </div>
  );
}
