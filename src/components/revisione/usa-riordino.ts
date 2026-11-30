"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

/**
 * Riordino di un elenco verticale trascinando una maniglia (dito, mouse o penna)
 * oppure con le frecce su/giù quando la maniglia ha il fuoco.
 * L'elemento si sposta di posto appena il puntatore supera la metà del vicino.
 */
export function useRiordino(numero: number, onSposta: (da: number, a: number) => void) {
  const elementi = useRef<(HTMLElement | null)[]>([]);
  const corrente = useRef<number | null>(null);
  const [trascinato, setTrascinato] = useState<number | null>(null);

  function destinazione(y: number, da: number): number {
    let a = da;
    for (let i = 0; i < numero; i++) {
      const el = elementi.current[i];
      if (!el || i === da) continue;
      const r = el.getBoundingClientRect();
      const meta = r.top + r.height / 2;
      if (i < da && y < meta) a = Math.min(a, i);
      if (i > da && y > meta) a = Math.max(a, i);
    }
    return a;
  }

  return {
    trascinato,
    /** Da assegnare all'elemento i-esimo dell'elenco. */
    elemento: (i: number) => (el: HTMLElement | null) => {
      elementi.current[i] = el;
    },
    /** Proprietà della maniglia dell'elemento i-esimo (un <button>). */
    maniglia: (i: number) => ({
      onPointerDown(e: PointerEvent<HTMLElement>) {
        e.currentTarget.setPointerCapture(e.pointerId);
        corrente.current = i;
        setTrascinato(i);
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const da = corrente.current;
        if (da === null) return;
        const a = destinazione(e.clientY, da);
        if (a !== da) {
          onSposta(da, a);
          corrente.current = a;
          setTrascinato(a);
        }
      },
      onPointerUp() {
        corrente.current = null;
        setTrascinato(null);
      },
      onPointerCancel() {
        corrente.current = null;
        setTrascinato(null);
      },
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        if (e.key === "ArrowUp" && i > 0) {
          e.preventDefault();
          onSposta(i, i - 1);
        } else if (e.key === "ArrowDown" && i < numero - 1) {
          e.preventDefault();
          onSposta(i, i + 1);
        }
      },
      style: { touchAction: "none" as const, cursor: trascinato === i ? "grabbing" : "grab" },
    }),
  };
}
