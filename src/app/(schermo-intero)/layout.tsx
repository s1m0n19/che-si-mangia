import { BarraOffline } from "@/components/offline/barra-offline";
import { Sincronizza } from "@/components/offline/sincronizza";

/** Schermate a tutto schermo (revisione, modalità cucina): senza navigazione, con la barra "Senza rete" (fase 10). */
export default function SchermoInteroLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <BarraOffline />
      <Sincronizza />
      {children}
    </>
  );
}
