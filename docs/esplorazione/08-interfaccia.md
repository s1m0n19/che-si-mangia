# Fase 8 — Interfaccia e navigazione

> Stato: **consolidata** (confermata il 2026-11-22)

## 1. Decisioni confermate

- **Struttura**: 3 sezioni + Aggiungi → **Cucino · Ricette · [+] Aggiungi · Impostazioni**. Barra in basso su telefono, laterale su tablet/PC.
- **Home = sezione "Cucino"** (home riepilogativa):
  - grande pulsante **"Cosa cucino?"** che apre la ricerca per ingredienti;
  - **ricette in corso oggi** (riprendi con spunte e porzioni);
  - ricette **aperte o aggiunte di recente**.
- **Idee IA recenti** (generate, non salvate): nella schermata "Cosa cucino?", accanto a "Proponimi qualcosa di nuovo".
- **Archivio "Ricette"**: lista compatta (titolo, portata, tempo, ♥) + ricerca per nome + filtri rapidi (portata, cuore, tag).
- **Pagina ricetta + pulsante "Cucina"**: pagina normale per leggere, modificare, condividere, creare varianti; la modalità cucina offre testo grande, spunte, schermo acceso, **porzioni regolabili**.
- **Stile grafico**: **caldo da ricettario** (toni crema e terracotta, titoli serif). Funziona senza foto.
- **Tema**: chiaro/scuro automatico dal dispositivo.

## 2. Proposte scartate

| Proposta | Motivo |
|----------|--------|
| Schermata unica con barra centrale / 2 sole sezioni | Meno chiare |
| Ricerca direttamente in home / percorso a passi | Preferita la home riepilogativa |
| Home separata dalla sezione Cucino | Una voce in più inutile |
| Preferiti e idee IA in home | Non selezionati |
| Portate come "capitoli" iniziali dell'archivio | Preferita lista + filtri |
| Ricetta sempre in modalità cucina | Interfaccia più carica |
| Stili minimale, colorato, scuro; interruttore tema | Preferito lo stile caldo e il tema automatico |

> **Stile confermato dopo i mockup comparativi** (2026-11-22): tavola "Che si mangia? – Confronto stili" su claude.ai (privata): https://claude.ai/artifact/2gQt3xTAEEGKi2qbDF4X3D
> Contiene: 4 stili × (Home, Cosa cucino?), variante scura dello stile A, modalità cucina su tablet nello stile A.
> Mockup esplorativi, non definitivi.

## 3. Questioni aperte

- **Flusso "Aggiungi"** (proposta): una schermata con tre ingressi — incolla testo, incolla link, compila a mano — che portano tutti alla schermata di revisione.
- Mockup definitivi da realizzare dopo `SPEC.md`, se desiderato.

## 4. Nuove idee emerse

- **"In corso oggi" come ponte telefono → tablet**: decidi al telefono, ritrovi la ricetta sul tablet in cucina. Implica sincronizzazione dei dati tra dispositivi (→ Fase tecnica).
