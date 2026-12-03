# import/

Inserimento con l'IA e import da link (fase 5, ARCHITETTURA §4.4, D94–D96).

- `strutturazione.ts` — testo → `strutturaRicetta` (con i nomi dell'elenco) → ricetta + proposte per gli ingredienti nuovi.
- `indirizzi.ts` — controllo degli indirizzi (solo http/https pubblici) e riconoscimento dei social.
- `scarica.ts` — scaricamento sicuro: DNS controllato, reindirizzamenti a mano, 10 s, 3 MB, solo HTML.
- `pagina.ts` — JSON-LD schema.org/Recipe, testo principale, metadati (didascalie dei social).
- `righe.ts` — conversione semplice senza IA, usata solo se l'IA non è disponibile.
- `leggi-link.ts` — il flusso completo dell'import da link.

Logica pura con test in `import.test.ts`.
