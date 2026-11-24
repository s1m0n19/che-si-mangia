"use client";

import { useEffect } from "react";

/** Registra il service worker (solo in produzione, per non interferire con lo sviluppo). */
export function RegistraServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((errore) => console.error("Service worker non registrato", errore));
  }, []);

  return null;
}
