# Fase 9 — Da foto o screenshot, difficoltà e attrezzatura

> **Progettata**: 2026-12-15 · **Riferimenti**: SPEC §16 (Evoluzione), §6.2 (inserimento), §12 (revisione), §13 (IA), §14 (export) · ARCHITETTURA §3.1, §4.3, §5 · D20, D52, D79, D88, D93, D95, D96, D101
>
> Obiettivo: le ricette entrano anche da una foto (pagine di libri, schede scritte a mano, screenshot di post e reel) e portano con sé difficoltà e attrezzi necessari, così in "Cosa cucino?" e nell'archivio si può cercare "facile e senza forno".

## Scelte di impostazione (2026-12-15)

| Tema | Scelta |
|---|---|
| Interfaccia | **Prima un mockup**: "Da foto o screenshot", difficoltà e attrezzi nella revisione e nella pagina ricetta, filtri, riepilogo delle ricette esistenti |
| Immagini per ricetta | **Fino a 5**, lette insieme dall'IA (due pagine di un libro, le slide di un carosello…); da fotocamera, galleria o incolla su computer; 2–5 centesimi |
| Conservazione | **No**: l'immagine serve solo a leggere la ricetta e non si salva (niente archiviazione di file, export invariato su questo punto) |
| Ricette esistenti | **Una passata dell'IA, poi conferma**: pochi centesimi in tutto, con una pagina di riepilogo per confermare o correggere; le ricette nuove arrivano in revisione già con difficoltà e attrezzi |
| Attrezzatura | **Elenco fisso + filtri**: scelta da un elenco breve; filtro per difficoltà e "senza…" attrezzo in "Cosa cucino?" e nell'archivio |

Scelte tecniche (Claude):
- **modello dati**: `recipe.difficolta` (facile, media, impegnativa; null = non indicata) e `recipe.attrezzatura` (elenco di valori presi da `ATTREZZI` in `domain/`), con vincoli `check` come portata e unità; migrazione;
- **attrezzi**: forno, microonde, planetaria, robot da cucina, frullatore, frullatore a immersione, friggitrice ad aria, pentola a pressione, griglia, gelatiera, macchina per la pasta. Le pentole e gli attrezzi comuni (padella, teglia, fruste) non si elencano: servono a distinguere ciò che non tutti hanno o che si vuole evitare;
- **IA**: `Ricetta` (lo schema inviato ai fornitori) acquista `difficolta` e `attrezzatura`, quindi strutturazione, generazione e varianti li restituiscono; istruzioni con criteri chiari per la difficoltà;
- **export**: il file passa alla **versione 2** con i due campi; i file della versione 1 restano ripristinabili (convertiti con difficoltà non indicata e nessun attrezzo) [D79];
- **filtri**: `Richiesta` della ricerca e `FiltriArchivio` acquistano difficoltà massima e attrezzi esclusi; le ricette senza difficoltà indicata passano il filtro di difficoltà solo se non è impostato;
- **ricette esistenti**: compito IA `classificaRicette` (molte ricette per chiamata, solo titolo, ingredienti e passaggi), proposte mostrate in Impostazioni → "Difficoltà e attrezzatura" per conferma; nulla si scrive senza conferma;
- **da foto**: le immagini si riducono nel browser (lato lungo 1600 px, JPEG), arrivano a un route handler (il totale può superare il limite di 1 MB delle azioni server) e passano al fornitore come immagini nel messaggio; `Fornitore` acquista il supporto alle immagini (OpenAI e Anthropic); il resto è il flusso di "Incolla testo": revisione precompilata con il riepilogo degli ingredienti nuovi [D95]. Nessuna immagine resta sul server.

## Passi

### 1. Mockup (Claude → approvazione utente)
- Telefono: "Da foto o screenshot" con le miniature, difficoltà e attrezzi nella revisione e nella pagina ricetta, filtri di "Cosa cucino?", riepilogo delle ricette esistenti.

### 2. Difficoltà e attrezzatura nel modello (Claude)
- Migrazione, `domain/` (costanti, archivio, revisione), revisione, pagina ricetta, schema e istruzioni IA, export versione 2 con conversione della versione 1.

### 3. Filtri (Claude)
- Difficoltà e "senza…" attrezzo in "Cosa cucino?" e nell'archivio, con test.

### 4. Ricette esistenti (Claude)
- `classificaRicette`, pagina di riepilogo con conferma; prova reale sul ramo dev (pochi centesimi, con conferma).

### 5. Da foto o screenshot (Claude)
- Immagini nei fornitori, pagina `/aggiungi/foto`, route handler, revisione precompilata; prova reale (2–5 centesimi, con conferma).

### 6. Verifica e pubblicazione (utente + Claude)
- Collaudo dell'utente in locale; push dopo conferma; in produzione la passata sulle ricette esistenti.

## Stato
- [x] 1 (mockup approvato il 2026-12-15: tavole "Fase 9 · Da foto, difficoltà e attrezzatura") · [x] 2 · [x] 3 · [x] 4 (prova reale riuscita il 2026-12-15: 10 ricette in 5,5 s, meno di un centesimo) · [x] 5 (prova reale riuscita il 2026-12-15: due immagini in 24,5 s, circa 3 centesimi) · [x] 6 (collaudo riuscito e pubblicazione il 2026-12-15)
