# Fase 1 — Archivio e revisione

> **Progettata**: 2026-11-29 · **Riferimenti**: SPEC §6.1, §6.2, §8.1, §8.2, §10, §12, CA-08 · ARCHITETTURA §3.1, §4.1 · D14–D17, D23, D24, D34, D38, D45, D57, D58, D67, D69, D82–D85, D89–D90
>
> Obiettivo: le prime pagine vere dell'app. Un archivio di ricette con lista, ricerca e filtri; una **schermata di revisione** unica per inserire e modificare ricette, utilizzabile anche senza IA; una scheda semplice per leggere una ricetta. Inserimento da testo e da link: fase 5. Pagina ricetta completa (porzioni, modalità cucina): fase 4. Ricerca per ingredienti: fase 3.

## Scelte di impostazione (2026-11-29)

| Tema | Scelta |
|---|---|
| Schermata di revisione | **Prima un mockup** (telefono e tablet) sulla tavola dei mockup approvati; si costruisce dopo l'ok |
| Ingrediente non in elenco | **Si crea al momento**: famiglia esistente o nuova, con proprietà da confermare [D23, D34] |
| Lettura di una ricetta | **Scheda semplice** in sola lettura con cuore, Modifica, Elimina; la fase 4 la arricchisce |
| Ricette di prova | **Esempi dalla prova IA** (fase 0b), caricati **solo nel ramo `dev`**; la produzione resta vuota |

Scelte tecniche (Claude):
- pagine renderizzate dal server e **azioni server** per le scritture, tutte protette da `richiediSessione()` e controllate con le regole di `domain/regole.ts`; la copia completa dei dati nel browser (ARCHITETTURA §4.1) arriva con la ricerca della fase 3;
- **Elimina** con conferma nella pagina;
- salvando una ricetta si aggiorna il contatore d'uso degli ingredienti, che ordina l'autocompletamento [D38]; aprendo una ricetta si aggiorna la data di ultima apertura (per "Aperte di recente", fase 4).

## Passi

### 1. Mockup della revisione (Claude → approvazione utente)
- Telefono e tablet, sulla tavola esistente: campi principali, ingredienti con gruppi, nota, facoltativo, quantità numerica o a testo, valore originale convertito, ingrediente nuovo da classificare, passaggi riordinabili, tag con suggerimenti, note, salvataggio "Aggiorna questa" / "Salva come nuova" [RF-14].

### 2. Tabelle delle ricette (Claude)
- `recipe`, `recipe_ingredient`, `recipe_step`, `tag`, `recipe_tag` (ARCHITETTURA §3.1 con gruppo, nota, valore originale, note: D82–D85), migrazione; conversione tra la struttura `Ricetta` di `domain/` e le tabelle, con test.

### 3. Letture e scritture (Claude)
- Lista con ricerca per nome e filtri (portata, preferiti, tag); dettaglio; salva nuova, aggiorna, salva come nuova (con riferimento all'originale); elimina; preferito; tag già usati; suggerimenti di ingredienti (varianti e sinonimi, i più usati prima); creazione di un ingrediente nuovo.

### 4. Schermata di revisione (Claude)
- Componente unico, in modalità "nuova" e "modifica", costruito sul mockup approvato. Funziona interamente a mano [RF-13, CA-08]; le fasi 5 e 6 lo riuseranno precompilato dall'IA.

### 5. Aggiungi (Claude)
- Tre ingressi [RF-10]: "Compila a mano" porta alla revisione vuota; "Incolla testo" e "Incolla link" visibili come "in arrivo" (fase 5).

### 6. Ricette e scheda (Claude)
- Lista compatta (titolo, portata, tempo totale, cuore) con ricerca e filtri rapidi [RF-04]; scheda in sola lettura con Modifica ed Elimina.

### 7. Ricette di esempio nel ramo `dev` (Claude)
- Script che carica una decina di ricette strutturate nella prova 0b, collegandone gli ingredienti all'elenco (e creando quelli mancanti con la classificazione già proposta dall'IA). Mai in produzione.

### 8. Verifica e pubblicazione (Claude + utente)
- Test automatici (conversione, regole), controllo a schermo su telefono e tablet, chiaro e scuro; collaudo dell'utente con una ricetta vera inserita a mano; pubblicazione.

## Criteri di completamento
- Si crea, modifica (aggiorna o salva come nuova), legge ed elimina una ricetta completa senza IA [CA-08; la parte "compare nella ricerca per ingredienti" si verifica nella fase 3]
- Lista con ricerca per nome e filtri per portata, preferiti e tag; cuore funzionante
- Ingredienti nuovi creati dalla revisione con famiglia e proprietà confermate
- Build, lint e test verdi; pubblicato in produzione

## Stato
- [x] 1 (mockup approvato il 2026-11-29: tavole "Fase 1 · Revisione ricetta") · [x] 2 · [x] 3 · [x] 4 · [x] 5 · [x] 6 · [x] 7 · [x] 8

## Esito (2026-12-01)
- Passi 1–8 completati; pubblicato in produzione (archivio vuoto). Collaudo dell'utente sul ramo `dev`: giro completo approvato.
- Caricando le ricette di esempio sono emerse lacune nell'elenco ingredienti: migrazione `0005_elenco_integrazioni` (10 varianti, 2 famiglie nuove — bicarbonato, acqua tra i condimenti —, 27 sinonimi), approvata dall'utente.
- Piccole differenze dal mockup decise in costruzione: "a parole…" come voce dell'elenco delle unità al posto della spunta; portata a pulsanti anche su tablet; "Togli gruppo" sposta le righe nel gruppo vicino.
