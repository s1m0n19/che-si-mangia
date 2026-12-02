/** Segnaposto delle schede mentre caricano. */
export function CaricamentoScheda() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <span className="sr-only">Caricamento…</span>
      <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
      <div className="h-12 w-2/3 animate-pulse rounded bg-muted" />
      <div className="h-40 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
