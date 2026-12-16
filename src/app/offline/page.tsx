import type { Metadata } from "next";
import { AppOffline } from "@/components/offline/app-offline";

export const metadata: Metadata = { title: "Senza rete · Che si mangia?" };

/**
 * App senza rete (fase 10): pagina statica, senza dati del server, servita dal service worker quando
 * una pagina non si apre. I dati vengono dalla copia sul dispositivo.
 */
export default function OfflinePage() {
  return <AppOffline />;
}
