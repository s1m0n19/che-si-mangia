import { Suspense } from "react";
import { Navigazione, NavigazioneBase } from "@/components/navigazione";
import { BarraOffline } from "@/components/offline/barra-offline";
import { Sincronizza } from "@/components/offline/sincronizza";

/** Guscio dell'app (solo dopo l'accesso): navigazione a 4 sezioni e contenuto; copia offline in sottofondo (fase 10). */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <BarraOffline />
      <Sincronizza />
      <div className="flex min-h-full flex-1 flex-col md:flex-row">
        <Suspense fallback={<NavigazioneBase pathname={null} />}>
          <Navigazione />
        </Suspense>
        <main className="flex-1 px-5 pt-8 pb-28 md:px-10 md:pb-10">
          <div className="mx-auto w-full max-w-3xl has-[[data-largo]]:max-w-6xl">{children}</div>
        </main>
      </div>
    </>
  );
}
