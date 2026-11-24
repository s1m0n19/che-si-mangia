# Fase 5 — In cucina

> Stato: **consolidata** (confermata il 2026-11-22)

Principio guida: **poche funzioni, ma impeccabili**.

## 1. Decisioni confermate

- **Layout**: pagina unica in modalità cucina, testo grande; su tablet/PC due colonne (ingredienti a sinistra, passaggi a destra).
- **Aiuti in modalità cucina**:
  - spunta di ingredienti e passaggi;
  - **quantità mostrate nei passaggi**, ricalcolate per le porzioni scelte;
  - **schermo sempre acceso** (Screen Wake Lock API: supportata dai browser moderni, richiede HTTPS e pagina visibile).
- **Interazione**: pulsanti e aree di tocco grandi, gesti semplici; nessun comando vocale.
- **Stato della cottura**: spunte e porzioni restano fino a fine giornata, poi la ricetta riparte pulita.

## 2. Idee future

- Seguire più ricette "in corso" contemporaneamente (cene con più portate).

## 3. Proposte scartate

| Proposta | Motivo |
|----------|--------|
| Vista un passaggio alla volta / doppia vista | Preferita la visione d'insieme |
| Timer nell'app | Si usano timer di telefono o forno |
| Comandi vocali | Poco affidabili, non necessari |
| Informazioni nutrizionali | Non servono |

## 4. Questioni aperte e implicazioni

- **Collegamento passaggi ↔ ingredienti**: necessario per le quantità nei passaggi. Proposto dall'IA in strutturazione, previsto anche in revisione manuale; se manca, il passaggio resta testo semplice.
- **Porzioni regolabili dalla modalità cucina**: dato per scontato, da verificare nella fase Interfaccia.
- **Schermo sempre acceso**: verificare sui dispositivi reali nella fase tecnica.
