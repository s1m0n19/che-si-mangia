# Fase 4 — Fonti, creazione e IA

> Stato: **consolidata** (confermata il 2026-11-22)

## 1. Decisioni confermate

- **Inserimento**: si scrive o incolla testo libero → l'IA lo struttura (ingredienti, quantità, famiglie, facoltativi, passaggi) → revisione → salvataggio.
- **Import dal web**: si incolla un link → lettura dei dati strutturati del sito (es. schema.org/Recipe), con ripiego sull'IA se mancano → revisione → salvataggio. **Il link d'origine viene conservato.**
- **Compiti dell'IA**:
  - generare ricette su misura (ingredienti disponibili + filtri);
  - creare varianti delle ricette dell'archivio;
  - strutturare testi e pagine importate.
- **Famiglie di ingredienti**: elenco iniziale + famiglia proposta dall'IA per gli ingredienti nuovi durante la strutturazione, confermata in revisione.
- **Senza IA**: la schermata di revisione si compila a mano e fa da modulo di inserimento.
- **Proposte dell'IA**: 3–4 idee brevi (titolo + una riga); la ricetta completa viene generata solo per quella scelta.
- **Generate non salvate**: restano in una **cronologia recente** e poi scadono.
- **Costi**: servizio IA a consumo con tetto di spesa; senza IA l'app resta usabile per archivio e ricerca.

## 2. Funzionalità emerse

- La **schermata di revisione** è un componente centrale e unico, usato per inserimento, import, generazione e modifica.

## 3. Proposte scartate

| Proposta | Motivo |
|----------|--------|
| Modulo campo per campo come via principale | Lento; sopravvive come schermata di revisione |
| Import incollando testo copiato / import rimandato | Preferito l'import da link |
| Classificazione ingredienti come compito separato | Assorbita dalla strutturazione |
| Solo soluzioni IA gratuite | Qualità/disponibilità limitate |
| IA rimandata dopo l'MVP | "Inventare" è una priorità |
| Una ricetta completa subito / dialogo di affinamento | Preferite 3–4 idee brevi |

## 4. Questioni aperte

- Origine e ampiezza dell'elenco iniziale delle famiglie di ingredienti.
- Tetto di spesa mensile e comportamento al raggiungimento (avviso, blocco).
- Contesto passato all'IA (base fissa, esclusioni, preferenze, preferiti) → Fase "Personalizzazione".
- Durata della cronologia recente (giorni o numero di ricette).
- Privacy: invio di ingredienti e ricette a un servizio esterno → Fase tecnica.
- Scelta del fornitore IA e stima dei costi reali → Fase tecnica.

## 5. Nuove idee emerse

- "Altre 3 idee": rigenerare le proposte senza reimpostare i filtri.
- Import + variante in un passo ("questa ma per 8 e senza latticini").
