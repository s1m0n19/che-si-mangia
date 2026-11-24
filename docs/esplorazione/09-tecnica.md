# Fase 9 — Tecnica e sostenibilità

> Stato: **consolidata** (confermata il 2026-11-22)

## Vincoli tecnici derivati dalle decisioni precedenti

| Decisione | Conseguenza tecnica |
|---|---|
| Telefono + tablet, "in corso oggi" condiviso | Archivio centrale sincronizzato (non solo storage del browser) |
| IA a consumo | Chiave IA lato server, mai nel browser |
| Import da link | Lettura delle pagine lato server (limiti CORS dei browser) |
| Schermo sempre acceso | HTTPS |
| Uso personale e privato | Accesso protetto, un solo utente |
| Offline in Evoluzione | Web app installabile (PWA) predisposta fin dall'inizio |

## 1. Decisioni confermate

- **Sviluppo**: dall'utente, con forte supporto IA → stack **molto diffuso e ben documentato**.
- **Hosting**: **piattaforma gestita** (hosting + database gestito, HTTPS e backup inclusi).
- **Accesso**: **login con account esistente** (Google/Apple o link via email), limitato a **un solo account autorizzato**.
- **Budget**: **0–5 €/mese** complessivi; piani gratuiti per hosting e database, la spesa reale è l'IA.
- **Backup**: backup del database a cura del fornitore + **export manuale** con promemoria periodico.
- **Formati di export**: **file dati completo e reimportabile** + **formato standard ricette** (schema.org/Recipe).
- **Ripristino** completo da file di export: **nell'MVP**.
- **Tetto di spesa IA**: avviso all'80%, blocco al 100% fino al mese successivo; app sempre usabile senza IA.
- **Fornitore IA**: scelto in progettazione tecnica; integrazione **isolata in un solo punto** per poterlo cambiare.
- **Elenco iniziale di famiglie, varianti e proprietà degli ingredienti**: **generato una volta con l'IA** (qualche centinaio di ingredienti comuni della cucina italiana) e **rivisto dall'utente** prima dell'uso.

## 2. Architettura di massima (orientamento, non decisione)

- Web app installabile (PWA), predisposta per l'offline futuro.
- Piccolo backend su piattaforma gestita: chiamate IA, lettura pagine importate, protezione della chiave.
- Database gestito con autenticazione integrata.
- Stack preciso (linguaggio, framework, fornitori): **da decidere in progettazione tecnica**.

## 3. Proposte scartate

| Proposta | Motivo |
|----------|--------|
| Server proprio (VPS / casa) | Manutenzione e sicurezza a carico dell'utente |
| Accesso solo da rete privata | Incompatibile con l'uso fuori casa |
| Login con password propria | Preferito account esistente |
| Export automatico periodico | Integrazione in più; basta l'export manuale con promemoria |
| Solo backup del fornitore | Dipendenza eccessiva |
| Export Markdown | Non selezionato |
| Tetto IA: solo avviso / blocco senza avvisi | Preferiti avviso + blocco |
| Elenco ingredienti vuoto / da fonte pubblica | Autocompletamento povero / licenze e adattamento |

## 4. Questioni aperte

- Limiti dei piani gratuiti (incluse pause per inattività) da verificare nella scelta del fornitore.
- Importo preciso del tetto di spesa IA e stima dei costi reali per un uso tipico.
- Durata della cronologia delle idee IA (Fase 4).
- Verifica dello schermo sempre acceso sui dispositivi reali.
