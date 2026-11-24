"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/auth/client";

export function AccediConGoogle() {
  const [inCorso, setInCorso] = useState(false);

  async function accedi() {
    setInCorso(true);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/",
      errorCallbackURL: "/accesso",
    });
    if (error) setInCorso(false);
  }

  return (
    <button
      type="button"
      onClick={accedi}
      disabled={inCorso}
      className="flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-primary px-5 text-lg font-semibold text-primary-foreground shadow-[0_6px_18px_rgba(120,60,30,0.18)] transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="currentColor">
        <path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.64 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.7 14.55 2.75 12 2.75 6.9 2.75 2.75 6.9 2.75 12S6.9 21.25 12 21.25c5.34 0 8.88-3.75 8.88-9.04 0-.6-.07-1.06-.15-1.51z" />
      </svg>
      {inCorso ? "Apertura di Google…" : "Accedi con Google"}
    </button>
  );
}

/** Mostra il motivo del rifiuto quando Better Auth rimanda qui con ?error=… */
export function ErroreAccesso() {
  const errore = useSearchParams().get("error");
  if (!errore) return null;

  const messaggio =
    errore === "account_non_autorizzato"
      ? "Questo account Google non è autorizzato. Accedi con l'account di casa."
      : "Accesso non riuscito. Riprova.";

  return (
    <p role="alert" className="rounded-2xl border border-destructive/40 bg-card p-4 text-destructive">
      {messaggio}
    </p>
  );
}
