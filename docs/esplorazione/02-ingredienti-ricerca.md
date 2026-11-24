# Fase 2 — Ingredienti e ricerca

> Stato: **consolidata** (confermata il 2026-11-22)

## 1. Decisioni confermate

- **Inserimento ingredienti**: scrittura con autocompletamento come base; testo o voce libera come comodità aggiuntiva (dipende dall'IA).
- **Dispensa**: base fissa di ingredienti "sempre presenti", definita una volta, più gli ingredienti freschi indicati al momento. Niente dispensa virtuale completa.
- **Risultati della ricerca**:
  - ricette *fattibili subito*;
  - ricette a cui *mancano 1–2 ingredienti*, con l'elenco di cosa manca (nella prima versione solo visualizzato).
- **Quantità**: contano solo per presenza; non entrano nella ricerca.
- **Precisione degli ingredienti**: **famiglie + varianti** (pomodoro → pelati, ciliegini, passata). Una variante conta come la famiglia, con un avviso se è diversa da quella richiesta.
- **Filtri combinabili con gli ingredienti**: tempo disponibile, tipo di piatto, numero di persone, ingredienti da escludere.
- **Archivio e IA**: prima si cerca nell'archivio personale; l'IA interviene **solo su richiesta** ("proponimi qualcosa di nuovo").

## 2. Rimandate a un rilascio futuro

- Suggerimenti di sostituzione ("non hai la panna? usa…").
- Aggiunta degli ingredienti mancanti alla lista della spesa.

## 3. Proposte scartate

| Proposta | Motivo |
|----------|--------|
| Dispensa virtuale completa | Troppa manutenzione, alto rischio di abbandono, suggerimenti sbagliati se non aggiornata |
| Ricerca basata sulle quantità | Complessità sproporzionata al beneficio |
| Foto del frigo | Non selezionata; al massimo idea futura |
| Modalità "da consumare" dedicata | Non selezionata; in parte coperta dalla ricerca con un solo ingrediente |

## 4. Questioni aperte

- ⚠️ **Chi cura l'elenco di famiglie e varianti?** Ipotesi: elenco iniziale predefinito che si arricchisce con l'uso; IA che propone la famiglia e utente che conferma; gestione manuale. → Fase "Fonti, creazione e IA".
- **Filtro "numero di persone"**: basta ricalcolare le porzioni, o servono indicazioni di scalabilità ("poco adatta a molte persone")? → Fase "Modello ricetta".
- **Base fissa**: facilità di modifica; gestione temporanea del "di solito c'è, ma stasera è finito".
- **Senza IA**: il testo libero e la voce non sono disponibili; resta l'autocompletamento. Da confermare come accettabile.

## 5. Nuove idee emerse

- **Ingredienti facoltativi nelle ricette**: un mancante facoltativo (es. prezzemolo) non fa finire la ricetta tra quelle "a cui manca qualcosa". Costo basso, grande miglioramento dei risultati. → Proposta per la fase "Modello ricetta".
