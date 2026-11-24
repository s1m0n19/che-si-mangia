# Fase 7 — Funzioni aggiuntive e priorità

> Stato: **consolidata** (confermata il 2026-11-22)

Criterio: l'MVP copre il **flusso principale** (davanti al frigo → proposte da archivio o IA → porzioni → cucino → salvo) e risolve il **catalogo vuoto** (inserimento e import rapidi).

## MVP

| Funzione | Valore | Frequenza | Complessità | Costi ricorrenti | Dipende da |
|---|---|---|---|---|---|
| Archivio ricette (modello essenziale, portata + tag, cuore, ricerca testuale) | Alto | Quotidiana | Bassa | — | — |
| Schermata di revisione/modifica (anche modulo manuale) | Alto | Settimanale | Media | — | Archivio |
| Inserimento da testo strutturato dall'IA | Alto | Settimanale, poi meno | Media | Bassi | IA, revisione |
| Import da link | Alto (catalogo vuoto) | Settimanale | Media | Molto bassi | Revisione |
| Famiglie, varianti e proprietà degli ingredienti + elenco iniziale | Alto (abilita la ricerca) | Invisibile | **Alta** | — | — |
| Ricerca per ingredienti (base fissa, "stasera manca", fattibili + mancano 1–2, filtri tempo/portata/persone/esclusioni) | Molto alto | Quotidiana | Media | — | Famiglie |
| Restrizioni: **senza glutine, senza lattosio, vegetariano, vegano** | Alto (ospiti) | Occasionale | Media | — | Proprietà ingredienti |
| Autocompletamento con ingredienti frequenti in testa | Medio | Quotidiana | Bassa | — | Famiglie |
| Ricalcolo porzioni | Alto (ospiti) | Frequente | Media | — | Quantità strutturate |
| Generazione IA (3–4 idee → ricetta) + cronologia recente | Alto | Settimanale | Media | Bassi | IA, contesto |
| Varianti IA delle ricette | Alto | Occasionale | Bassa (se esiste la generazione) | Bassi | Generazione |
| Modalità cucina (due colonne, spunte, schermo acceso, stato giornaliero) | Alto | Ogni cottura | Bassa-media | — | Archivio |
| Esportazione completa + ripristino da file *(ripristino aggiunto in Fase 9)* | Medio (sicurezza) | Rara | Bassa-media | — | Archivio |
| **Inviare una ricetta** (testo/condivisione) | Medio | Occasionale | Bassa | — | Archivio |

**Punto critico**: la gestione degli ingredienti (famiglie, varianti, proprietà, elenco iniziale) è la parte più complessa e regge ricerca e filtri. In caso di riduzione del progetto, è lì che conviene semplificare.

## Evoluzione

- 14 allergeni completi come restrizioni
- Quantità mostrate nei passaggi (collegamento passaggi ↔ ingredienti)
- Consultazione offline
- Inserimento ingredienti con testo o voce libera
- Sostituzioni
- Ingredienti mancanti → lista della spesa
- "Sorprendimi" dall'archivio
- Difficoltà e attrezzatura

## Idee future

- Stagionalità
- Più ricette "in corso" contemporaneamente

## Scartate in questa fase

| Proposta | Motivo |
|----------|--------|
| Import da foto | Non selezionato |
| Pianificazione settimanale | Poco coerente con "decido davanti al frigo" |
| Stampa ottimizzata | Non selezionata |
