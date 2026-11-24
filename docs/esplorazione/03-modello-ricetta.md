# Fase 3 — Modello della ricetta e catalogo

> Stato: **consolidata** (confermata il 2026-11-22)

## 1. Decisioni confermate

- **Classificazione**: portata fissa e obbligatoria (antipasto, primo, secondo, contorno, piatto unico, dolce…) + tag liberi.
- **Campi della ricetta**:
  - titolo
  - portata
  - tag
  - porzioni di riferimento
  - tempi: preparazione + cottura
  - ingredienti (famiglia/variante, quantità) con indicazione dei **facoltativi**
  - procedimento
- **Memoria personale**: solo **preferito (cuore)**.
- **Affidabilità**: nessuna distinzione tra ricette provate e non provate; si salva solo ciò che interessa.
- **Varianti / modifiche**: al salvataggio si sceglie "aggiorna questa" oppure "salva come nuova" (con riferimento all'originale).
- **Porzioni**: numero di riferimento + **ricalcolo automatico** delle dosi. Il filtro "numero di persone" (Fase 2) si limita al ricalcolo; niente indicazioni di scalabilità.
- **Organizzazione**: niente raccolte né menù; bastano tag e ricerca.

## 2. Rimandate a un rilascio futuro

- Difficoltà e attrezzatura.

## 3. Proposte scartate

| Proposta | Motivo |
|----------|--------|
| Classificazioni strutturate multiple (stagione, occasione, regione) | Troppo lavoro per ricetta; coperte dai tag |
| Solo tag liberi | Serve una portata strutturata per il filtro "tipo di piatto" |
| Stato "da provare / provata" | Non ritenuto necessario |
| Note personali, diario preparazioni | Preferenza per un modello essenziale |
| Voto 1–5 | Basta il cuore |
| Raccolte, menù a portate, preparazioni base collegate | Bastano tag e ricerca |
| Fonte visibile, indicazioni di scalabilità | Non ritenute necessarie |
| Sovrascrittura o nuova ricetta obbligatoria; storico versioni | Preferita la scelta al salvataggio |

## 4. Questioni aperte e implicazioni

- **Quantità strutturate**: il ricalcolo richiede numero + unità. Da decidere la gestione di "q.b." / "un pizzico" (non ricalcolabili) e la normalizzazione delle quantità nelle ricette importate o generate.
- **Link d'origine** delle ricette importate dal web: conservarlo, anche nascosto? → Fase "Fonti, creazione e IA".
- **Coerenza dei tag**: autocompletamento dei tag esistenti per evitare duplicati (#primo / #primi). → Dettaglio UX.

## 5. Note critiche (a verbale, non da riaprire)

- Senza diario non saranno possibili funzioni come "non la faccio da tanto" o "cosa ho servito agli ospiti".
- Senza distinzione di affidabilità, molte ricette generate salvate potrebbero abbassare la qualità dell'archivio.
- Entrambe le scelte sono coerenti con la semplicità e reversibili in futuro.
