# Fase 4 — Pagina ricetta e modalità cucina

> **Progettata**: 2026-12-02 · **Riferimenti**: SPEC §6.5 (RF-40…47), §6.6 (RF-50), §10.2, §11.5, RNF-15, CA-06, CA-12, CA-13, CA-17, CA-18 · ARCHITETTURA §3.3, §4.1, §5 · D28–D31, D43, D46, D62, D65, D68 · verifiche preliminari §3 (Screen Wake Lock)
>
> Obiettivo: cucinare con l'app. La scheda diventa la pagina ricetta completa, con porzioni regolabili e il pulsante "Cucina"; la modalità cucina ha testo grande, spunte, passaggio corrente evidenziato e schermo sempre acceso, e il suo stato si ritrova su tutti i dispositivi fino a fine giornata ("In corso oggi"). La home mostra "In corso oggi" e "Aperte di recente".

## Scelte di impostazione (2026-12-02)

| Tema | Scelta |
|---|---|
| Interfaccia | Modalità cucina su tablet e home già approvate; **prima un mockup** della pagina ricetta (telefono e tablet) e della modalità cucina sul telefono |
| Ingresso in "In corso oggi" | **Aprendo la modalità cucina**, anche prima di spuntare qualcosa |
| Uscita da "In corso oggi" | **Resta fino a mezzanotte**: nessun pulsante "Ho finito", lo stato si azzera da solo a fine giornata [D31] |
| "Aperte di recente" | **Ultime 5, aperte o aggiunte** [RF-50] |

Scelte tecniche (Claude):
- tabella `cooking_state` (ARCHITETTURA §3.3): ricetta, giorno, persone, ingredienti e passaggi spuntati (per posizione), una riga per ricetta e giorno; il **giorno** è quello di Roma (`Europe/Rome`), uguale per tutti i dispositivi; le righe dei giorni passati si ignorano e si puliscono alla prima scrittura;
- spunte e porzioni si salvano sul server dopo ogni modifica, con un breve ritardo per raggruppare le scritture (ARCHITETTURA §5); se la ricetta viene modificata, il suo stato del giorno si azzera (le posizioni non corrisponderebbero più);
- **schermo sempre acceso** con la Screen Wake Lock API, richiesta all'apertura e di nuovo quando la pagina torna visibile; se il browser non la supporta, un messaggio discreto [CA-13];
- passaggio corrente = il primo non spuntato; avanzamento ("passaggio 3 di 6") e scelta del passaggio corrente nella logica pura di `domain/cucina.ts`, con test;
- porzioni ricalcolate con `domain/porzioni.ts` (fase 3), con il segno di "arrotondato" [RF-47];
- arrivando dalla ricerca con una restrizione, pagina ricetta e modalità cucina ricevono le restrizioni attive: avviso di sicurezza [RNF-15] e facoltativi che le violano barrati con "da omettere" [RF-46, CA-17];
- la modalità cucina è a tutto schermo, senza navigazione (come nel mockup): il gruppo di route `(revisione)` diventa `(schermo-intero)` e ospita revisione e cucina.

## Passi

### 1. Mockup (Claude → approvazione utente)
- Pagina ricetta su telefono e tablet (porzioni ±, "Cucina", cuore, Modifica, avviso e facoltativi da omettere); modalità cucina sul telefono.

### 2. Stato di cottura (Claude)
- Tabella `cooking_state` e migrazione; letture e scritture (stato del giorno, "In corso oggi", "Aperte di recente"); azzeramento quando la ricetta cambia; `domain/cucina.ts` con test.

### 3. Pagina ricetta (Claude)
- La scheda diventa pagina ricetta: porzioni regolabili al volo [D46], pulsante "Cucina", avviso e facoltativi da omettere quando si arriva con restrizioni.

### 4. Modalità cucina (Claude)
- Telefono e tablet (due colonne) [RF-41]: spunte, passaggio corrente, porzioni con pulsanti grandi, schermo sempre acceso, stato salvato sul server.

### 5. Home (Claude)
- "In corso oggi" (persone, avanzamento, "Riprendi") e "Aperte di recente" sotto il pulsante "Cosa cucino?", come nel mockup.

### 6. Verifica e pubblicazione (Claude + utente)
- Test automatici; controllo a schermo su telefono e tablet, chiaro e scuro; collaudo dell'utente su due dispositivi (CA-12) e dello schermo acceso su telefono reale (CA-13); pubblicazione.

## Criteri di completamento
- CA-06 e CA-18 visibili nella pagina ricetta con le porzioni regolate al volo
- CA-12: spunte e persone ritrovate su un altro dispositivo lo stesso giorno, azzerate il giorno dopo
- CA-13: schermo acceso in modalità cucina sui browser compatibili, messaggio sugli altri
- CA-17: facoltativo da omettere barrato in modalità cucina con la restrizione attiva
- Home con "In corso oggi" e "Aperte di recente"
- Build, lint e test verdi; pubblicato in produzione

## Stato
- [x] 1 (mockup approvato il 2026-12-02: tavole "Fase 4 · Pagina ricetta e modalità cucina") · [x] 2 · [x] 3 · [x] 4 · [x] 5 · [x] 6

## Esito (2026-12-03)
- Passi 1–6 completati; collaudo dell'utente in locale superato; pubblicato in produzione con la migrazione 0007 (`cooking_state`). Le prove su due dispositivi (CA-12) e dello schermo acceso su telefono reale (CA-13) si fanno in produzione.
- Scelte prese in costruzione: in modalità cucina sul telefono gli ingredienti stanno sopra i passaggi in un'unica pagina; il facoltativo da omettere non ha casella; le persone della pagina ricetta partono da quelle della ricerca, poi da quelle della cottura di oggi, poi dalla ricetta; "Esci" riporta alla pagina ricetta con le stesse persone.
- Verifiche in produzione (2026-12-14), su iPad con Safari e Android con Chrome: CA-12 superato (spunte e persone ritrovate sull'altro dispositivo in "In corso oggi"; l'azzeramento il giorno dopo si osserva il 2026-12-15); CA-13 superato (schermo acceso in modalità cucina oltre il tempo di blocco).
