/** Intestazione delle pagine non ancora sviluppate (fase 0). */
export function Segnaposto({
  titolo,
  descrizione,
  fase,
}: {
  titolo: string;
  descrizione: string;
  fase: string;
}) {
  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-[13px] tracking-[0.14em] text-muted-foreground uppercase">
          Che si mangia?
        </p>
        <h1 className="text-4xl leading-tight font-semibold">{titolo}</h1>
      </header>
      <div className="rounded-2xl border bg-card p-5">
        <p className="text-lg">{descrizione}</p>
        <p className="mt-2 text-sm text-muted-foreground">In arrivo nella {fase}.</p>
      </div>
    </section>
  );
}
