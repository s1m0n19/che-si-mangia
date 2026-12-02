"use client";

import { useSyncExternalStore } from "react";

const nessunAbbonamento = () => () => {};

/** "Buongiorno", "Buon pomeriggio" o "Buonasera" secondo l'ora del dispositivo; sul server "Ciao". */
export function Saluto() {
  const ora = useSyncExternalStore(nessunAbbonamento, () => new Date().getHours(), () => -1);
  if (ora < 0) return "Ciao";
  return ora < 13 ? "Buongiorno" : ora < 18 ? "Buon pomeriggio" : "Buonasera";
}
