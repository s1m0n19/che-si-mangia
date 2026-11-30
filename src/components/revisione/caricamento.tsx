/** Segnaposto mentre la revisione carica l'elenco degli ingredienti. */
export function CaricamentoRevisione() {
  return (
    <div className="flex min-h-dvh flex-col" aria-busy="true">
      <div className="h-[69px] border-b bg-card" />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pt-5 lg:px-8">
        <span className="sr-only">Caricamento…</span>
        <div className="h-5 w-24 animate-pulse rounded bg-muted" />
        <div className="h-12 animate-pulse rounded-lg bg-muted" />
        <div className="h-24 animate-pulse rounded-lg bg-muted" />
        <div className="h-40 animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  );
}
