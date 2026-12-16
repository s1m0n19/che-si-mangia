# Fase 10 — Consultazione offline

> **Progettata**: 2026-12-16 · **Riferimenti**: SPEC §16 (Evoluzione), RNF-14, ARCHITETTURA §4.1, §4.7 (PWA) · D49, D74, D101
>
> Obiettivo: l'app serve anche senza rete (cantina, campagna, supermercato). Ricette, modalità cucina, lista della spesa e "Cosa cucino?" funzionano sul dispositivo; le spunte fatte senza rete si inviano quando torna. Le funzioni che hanno bisogno del server (IA, modifica, aggiunta, impostazioni) restano spente, con una spiegazione.

## Scelte di impostazione (2026-12-16)

| Tema | Scelta |
|---|---|
| Cosa funziona senza rete | **Ricette e modalità cucina** (spunte salvate sul dispositivo), **lista della spesa** (spunte), **"Cosa cucino?"** (risultati dall'archivio, niente idee dell'IA) |
| Ricette sul dispositivo | **Tutte**: senza foto pesano poco; la copia si aggiorna a ogni apertura con la rete |
| Senza rete | **Barra discreta**: "Senza rete · ricette aggiornate ieri alle 18:32"; le funzioni che chiedono la rete non compaiono o sono spente con la spiegazione |
| Mockup | **No**: le schermate sono quelle di oggi, con la barra in più |

Scelte tecniche (Claude):
- **copia dei dati**: un route handler `/api/offline` (con sessione) restituisce in un solo JSON ciò che serve: ricette complete con le proprietà delle righe, dati della ricerca, lista della spesa, stato di cottura di oggi, data di aggiornamento. Il browser lo scarica in sottofondo a ogni apertura con la rete (al massimo una volta ogni pochi minuti) e lo tiene nella Cache Storage;
- **app offline**: una pagina statica `/offline`, senza dati del server, che legge la copia e mostra home, archivio, ricetta, modalità cucina, lista della spesa e "Cosa cucino?" con gli stessi componenti dell'app. Quando una pagina non si apre per mancanza di rete, il service worker risponde con `/offline` e la pagina sceglie la vista dall'indirizzo (es. `/ricette/12/cucina`). Pagina e file statici entrano in cache insieme alla copia dei dati;
- **scritture senza rete**: solo spunte (cucina e lista della spesa), in una coda sul dispositivo; al ritorno della rete si inviano nell'ordine, l'ultima spunta vince. Niente altro si modifica offline;
- **service worker**: nuova versione della cache; navigazioni fallite → `/offline`; `/api/offline` è l'unica API in cache (prima la rete). Il service worker resta registrato solo in produzione: le prove si fanno con `next build` + `next start`;
- logica pura (scelta della vista dall'indirizzo, coda delle spunte, età della copia) in `domain/offline.ts`, con test.

## Passi

### 1. Copia dei dati (Claude)
- `/api/offline` e letture in blocco; aggiornamento in sottofondo; barra "Senza rete" con l'età della copia.

### 2. App offline (Claude)
- Pagina `/offline` con le viste: home, archivio, ricetta, modalità cucina, lista della spesa, "Cosa cucino?"; service worker aggiornato.

### 3. Spunte senza rete (Claude)
- Coda delle spunte di cucina e lista; invio al ritorno della rete; test.

### 4. Verifica e pubblicazione (utente + Claude)
- Prova in locale con build di produzione e rete disattivata; collaudo dell'utente sul telefono dopo la pubblicazione (modalità aereo).

## Stato
- [x] 1 · [x] 2 · [x] 3 (prova in locale con build di produzione e server spento riuscita il 2026-12-16: ricetta, cucina con spunta in coda, lista, Cosa cucino?, archivio, «Serve la rete») · [x] 4 (pubblicata e collaudata sul telefono il 2026-12-16)
