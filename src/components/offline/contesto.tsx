"use client";

import { createContext, useContext, type ReactNode } from "react";

const Offline = createContext(false);

/** Dentro l'app offline (fase 10): i componenti nascondono ciò che chiede il server (IA, preferite, aggiunte). */
export function ModoOffline({ children }: { children: ReactNode }) {
  return <Offline value>{children}</Offline>;
}

export const useModoOffline = () => useContext(Offline);
