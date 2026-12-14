# Fase 7 — Export, ripristino, invio ricetta, promemoria

> **Progettata**: 2026-12-14 · **Riferimenti**: SPEC §6.8 (RF-70…74), §14, CA-15 · ARCHITETTURA §5 (formato del file, ripristino, schema.org), §7 (test) · D41, D52, D79
>
> Obiettivo: i dati restano tuoi. Da Impostazioni si scarica una copia completa dell'archivio (reimportabile) e una in formato schema.org/Recipe; da un file di export si ripristina tutto l'archivio. Se l'ultima copia è vecchia, l'app lo ricorda. Da ogni ricetta si invia il testo con la condivisione del dispositivo.

## Scelte di impostazione (2026-12-14)

| Tema | Scelta |
|---|---|
| Interfaccia | **Prima un mockup breve**: pagina "Export e ripristino" (con l'anteprima del ripristino), avviso del promemoria, "Invia" nella pagina ricetta |
| Promemoria [RF-73] | **Avviso nell'app**: se l'ultimo export ha più di 30 giorni (o non c'è mai stato e l'archivio ha ricette), un avviso discreto nella home e in Impostazioni con "Esporta ora". Nessun servizio esterno |
| Ripristino [RF-72] | **Anteprima + copia automatica**: scelto il file, si vede cosa contiene e cosa verrà sostituito; confermando, l'app scarica prima un export dei dati attuali, poi ripristina in un'unica transazione |
| Invio [RF-74] | **Ricetta completa per le persone scelte**: titolo, persone, ingredienti ricalcolati, passaggi (con le quantità ricalcolate, D100) e note; condivisione del dispositivo, altrimenti copia negli appunti |

Scelte tecniche (Claude):
- **file dati** come in ARCHITETTURA §5.1: `formato: "che-si-mangia-export"`, `versione: 1`, data, e i dati con gli id originali (ricette con righe, passaggi e tag; famiglie, varianti, sinonimi; tag; base fissa; impostazioni). Esclusi: stato di cottura, idee e consumi IA, dati di accesso;
- logica pura in `domain/esportazione.ts` (schema Zod del file, controllo dei collegamenti: ogni variante ha la sua famiglia, ogni riga la sua variante, ogni ricetta di partenza esiste) e testo dell'invio in `domain/condivisione.ts`, entrambi con test; lettura e scrittura del database in `export/` (server-only);
- **scaricamento** con due route handler (`/api/export` e `/api/export/schema-org`) che verificano la sessione e rispondono con `Content-Disposition: attachment` (`che-si-mangia-2026-12-14.json`); il service worker non mette in cache `/api/`;
- **ripristino** con un route handler POST (il file può superare il limite di 1 MB delle azioni server): convalida completa prima di toccare i dati, poi un unico `db.batch` che svuota le tabelle dell'archivio, reinserisce le righe con i loro id e riallinea le sequenze (`setval`). Le idee recenti che puntano a ricette salvate perdono il collegamento; lo stato di cottura del giorno si azzera;
- **promemoria**: nuova colonna `ultimo_export_il` in `settings` (migrazione 0010), aggiornata a ogni export completo;
- **schema.org**: un array JSON-LD di `Recipe` (nome, categoria, porzioni, tempi in ISO 8601, ingredienti come testo, passaggi come `HowToStep`, parole chiave dai tag); formato "con perdita" accettato [D52].

## Passi

### 1. Mockup (Claude → approvazione utente)
- Telefono: pagina "Export e ripristino" (export, ultimo export, ripristino), anteprima del ripristino con conferma, avviso del promemoria nella home, "Invia" nella pagina ricetta.

### 2. Export (Claude)
- `domain/esportazione.ts` con schema e controlli; lettura completa in `export/`; `/api/export` e `/api/export/schema-org`; pagina "Export e ripristino" in Impostazioni; migrazione 0010 e data dell'ultimo export.

### 3. Ripristino (Claude)
- Anteprima del file nel browser (conteggi, data, versione), copia automatica dei dati attuali, ripristino in un'unica transazione; prova di andata e ritorno sul ramo dev (export → ripristino → export identico) [CA-15].

### 4. Promemoria e invio (Claude)
- Avviso nella home e in Impostazioni; pulsante "Invia" nella pagina ricetta con la condivisione del dispositivo o la copia negli appunti.

### 5. Verifica e pubblicazione (utente + Claude)
- Collaudo dell'utente in locale; push dopo conferma; prova di export in produzione e verifica che il file si riapra.

## Stato
- [x] 1 (mockup approvato il 2026-12-14: tavole "Fase 7 · Export, ripristino, promemoria, invio") · [x] 2 · [x] 3 (andata e ritorno sul ramo dev identica il 2026-12-14; errore a metà → archivio intatto) · [x] 4 · [x] 5 (collaudo riuscito e pubblicazione il 2026-12-14)
