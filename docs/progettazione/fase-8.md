# Fase 8 — Lista della spesa, "Sorprendimi", sostituzioni

> **Progettata**: 2026-12-15 · **Riferimenti**: SPEC §16 (Evoluzione), §6.3 (ricerca), §6.5 (pagina ricetta e cucina), §11.5 (porzioni) · D37, D59, D91, D92, D93, D100, D101
>
> Obiettivo: aiutare prima e durante la cucina. Gli ingredienti che mancano finiscono in una lista della spesa unica, da spuntare al supermercato da qualsiasi dispositivo; "Sorprendimi" sceglie una ricetta fattibile che non cucini da un po'; se manca un ingrediente, l'IA suggerisce con cosa sostituirlo.

## Scelte di impostazione (2026-12-15)

| Tema | Scelta |
|---|---|
| Interfaccia | **Prima un mockup**: lista della spesa, aggiunta dalla ricerca e dalla ricetta, "Sorprendimi", foglio delle sostituzioni |
| Lista: da dove | **Da entrambe**: da "Cosa cucino?" sulle ricette in "Manca qualcosa" (solo i mancanti) e dalla pagina ricetta (gli ingredienti fuori dalla base fissa, per le persone scelte, togliendo a mano quelli che si hanno) |
| Lista: dove vive | **Una lista salvata**: unica, nel database, uguale su tutti i dispositivi; più ricette insieme con le quantità sommate per ingrediente; si spunta al supermercato, si svuota a fine spesa, si può inviare come testo |
| "Sorprendimi" | **Fattibili e non recenti**: tra le "Fattibili subito" della ricerca in corso (filtri e restrizioni compresi), escluse le ricette aperte negli ultimi 7 giorni; se non ce ne sono, tra quelle a cui manca un solo ingrediente. "Un'altra" pesca di nuovo |
| Sostituzioni | **IA, suggerimento al momento**: su un ingrediente della pagina ricetta o della cucina, "Non ce l'ho" → 2–3 alternative con dose e cosa cambia (circa 1 centesimo), tenendo conto della ricetta e della base fissa. La ricetta non cambia; per salvarla diversa c'è "Chiedi una variante" |

Scelte tecniche (Claude):
- **lista**: tabella `shopping_item` (una riga per variante e unità: quantità sommata o quantità a testo, ricette di provenienza, spuntata, ordine di inserimento); logica pura in `domain/spesa.ts` (somma per variante e unità con gli arrotondamenti di §11.5, raggruppamento per categoria dell'elenco, testo da inviare), con test; pagina `/spesa` raggiungibile dalla home;
- **mancanti** dalla ricerca: le righe che la ricerca segna come mancanti (D91: la riga generica è coperta da qualsiasi variante), ricalcolate per le persone della ricerca;
- **"Sorprendimi"** gira nel browser sulla copia locale della ricerca (`domain/sorprendimi.ts`, con test): serve la data di apertura delle ricette nella copia;
- **sostituzioni**: nuovo compito IA `proponiSostituzioni` (schema Zod in `domain/ricetta.ts`, istruzioni fisse in `ai/istruzioni.ts`, ricetta e base fissa nel messaggio), con il controllo del tetto e la registrazione in `ai_usage`; compare tra i compiti in "Stile di cucina e IA".

## Passi

### 1. Mockup (Claude → approvazione utente)
- Telefono: lista della spesa (per categoria, spunte, "Svuota", "Invia"), aggiunta dalla pagina ricetta, aggiunta da "Manca qualcosa", "Sorprendimi" in "Cosa cucino?", foglio "Non ce l'ho" con le alternative.

### 2. Lista della spesa (Claude)
- Tabella e migrazione; `domain/spesa.ts`; pagina `/spesa`; aggiunta dalla ricetta e dalla ricerca; voce nella home.

### 3. "Sorprendimi" (Claude)
- `domain/sorprendimi.ts`; pulsante in "Cosa cucino?" con la ricetta proposta e "Un'altra".

### 4. Sostituzioni (Claude)
- Compito IA, azione server, foglio nella pagina ricetta e in modalità cucina; prova reale (circa 1 centesimo, con conferma).

### 5. Verifica e pubblicazione (utente + Claude)
- Collaudo dell'utente in locale; push dopo conferma.

## Stato
- [x] 1 (mockup approvato il 2026-12-15: tavole "Fase 8 · Lista della spesa, Sorprendimi, sostituzioni") · [x] 2 · [x] 3 · [x] 4 (prova reale riuscita il 2026-12-15: 9 s, mezzo centesimo) · [x] 5 (collaudo riuscito e pubblicazione il 2026-12-15)
