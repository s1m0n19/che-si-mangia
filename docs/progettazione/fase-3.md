# Fase 3 — Ricerca per ingredienti

> **Progettata**: 2026-12-02 · **Riferimenti**: SPEC §6.3 (RF-20…26), §6.7 (RF-60), §10.2, §11, RNF-11, RNF-15, CA-01…06, CA-08, CA-17…19 · ARCHITETTURA §3.3, §4.1, §4.2 · D7–D12, D18, D33, D37, D38, D43, D62–D65, D68, D74, D79
>
> Obiettivo: il cuore dell'app. "Cosa cucino?": dico cosa ho, l'app mi mostra cosa posso preparare ("Fattibili subito", "Manca qualcosa"), con base fissa, "stasera manca…", filtri e restrizioni, tutto nel browser e senza IA. Generazione con l'IA ("Proponimi qualcosa di nuovo"): fase 6. Pagina ricetta con porzioni regolabili e modalità cucina: fase 4.

## Scelte di impostazione (2026-12-02)

| Tema | Scelta |
|---|---|
| Interfaccia | La schermata "Cosa hai?" è già approvata (tavola "Caldo · Cosa cucino?"); **prima un mockup dei pezzi mancanti**: pannelli dei filtri, "Senza…" (esclusioni e restrizioni), "Stasera manca…", avvisi nei risultati, base fissa in Impostazioni |
| Base fissa | **Proposta da rivedere**: una quindicina di basi comuni, mostrate con il mockup, poi corrette dall'utente in Impostazioni |
| Filtro persone | **Ricalcolo già ora**: regole di arrotondamento §11.5 con test; la scheda aperta dai risultati mostra le dosi per quelle persone. I pulsanti ± nella pagina ricetta restano alla fase 4 |
| Home e IA | La home ottiene il **grande pulsante "Cosa cucino?"**; sotto i risultati il blocco "Proponimi qualcosa di nuovo" è visibile ma **"in arrivo"** (fase 6) |

Scelte tecniche (Claude):
- la ricerca è logica pura in `domain/ricerca.ts` e il ricalcolo in `domain/porzioni.ts`, con test ricavati dai criteri CA-01…06 e CA-17…19 (ARCHITETTURA §4.2, §7);
- **copia dei dati nel browser** (ARCHITETTURA §4.1): la pagina riceve dal server ricette (righe con variante, famiglia, proprietà effettive, facoltativo), elenco ingredienti e base fissa; la ricerca gira a ogni tasto [RNF-11]; la copia si aggiorna quando l'app torna in primo piano e dopo ogni salvataggio;
- dichiarare la **variante generica** di una famiglia ("pomodoro") vale come dichiarare la famiglia (§11.2, punto 2); per questo la base fissa registra solo varianti (`pantry_staple.variant_id`), dove la generica sta per tutta la famiglia;
- "stasera manca…" non si salva sul server: vive nella ricerca in corso [ARCHITETTURA §3.3], che il browser ricorda durante la giornata (tornando indietro da una ricetta si ritrova tutto) e azzera il giorno dopo [CA-04];
- restrizioni: senza glutine, senza lattosio, vegetariano (niente carne/pesce), vegano (niente origine animale) [D33]; con una restrizione attiva compare l'avviso di sicurezza [RNF-15, D68];
- il filtro persone passa alla scheda (`/ricette/[id]?persone=N`), che mostra le dosi ricalcolate con il segno di "arrotondato" [D65].

## Passi

### 1. Mockup dei pezzi mancanti (Claude → approvazione utente)
- Telefono e tablet: pannelli di tempo, portata, persone; "Senza…" con esclusioni (famiglia o variante) e restrizioni; "Stasera manca…"; risultati con "variante diversa", "manca: …", "senza glutine se ometti: …" e avviso di sicurezza; blocco IA "in arrivo"; Impostazioni → Base fissa. Insieme, la proposta di base fissa.

### 2. Logica di ricerca e porzioni (Claude)
- `domain/ricerca.ts` (§11.1–11.4: disponibili, copertura con famiglie e varianti, classificazione, filtri, esclusioni, restrizioni, ordinamento) e `domain/porzioni.ts` (§11.5), con test dai CA.

### 3. Base fissa (Claude)
- Tabella `pantry_staple`, migrazione con la proposta approvata; Impostazioni → Base fissa (aggiungi con autocompletamento, togli).

### 4. "Cosa cucino?" (Claude)
- Copia dei dati per il browser; pagina costruita sul mockup: ingredienti con autocompletamento [RF-20], base fissa e "stasera manca…", filtri, risultati raggruppati e ordinati, blocco IA "in arrivo"; home con il pulsante "Cosa cucino?".

### 5. Persone (Claude)
- Scheda con dosi ricalcolate quando si arriva dai risultati con un numero di persone diverso [RF-24, CA-06, CA-18].

### 6. Verifica e pubblicazione (Claude + utente)
- Test automatici; controllo a schermo su telefono e tablet, chiaro e scuro; collaudo dell'utente con le ricette di esempio sul ramo `dev`; pubblicazione.

## Criteri di completamento
- CA-01…06, CA-17…19 verificati dai test e nell'app; la ricerca non chiama mai l'IA
- CA-08 completo: una ricetta inserita a mano compare nella ricerca per ingredienti
- Base fissa modificabile in Impostazioni; "stasera manca…" non la modifica e si azzera il giorno dopo
- Build, lint e test verdi; pubblicato in produzione

## Stato
- [x] 1 (mockup approvato il 2026-12-02: tavole "Fase 3 · Ricerca per ingredienti"; regole D91, D92) · [x] 2 · [x] 3 · [x] 4 · [x] 5 · [x] 6

## Esito (2026-12-02)
- Passi 1–6 completati; collaudo dell'utente sul ramo `dev` superato; pubblicato in produzione con la migrazione 0006 (base fissa e proposta iniziale).
- Decisioni nuove: D91 (riga generica coperta da qualsiasi variante, senza avviso), D92 (base fissa fatta di varianti, proposta di 15 basi).
- Scelte prese in costruzione: con il filtro tempo attivo le ricette senza tempo non compaiono; un ingrediente escluso ma facoltativo si omette ("ometti: …") come per le restrizioni; sotto i 5 g/ml l'arrotondamento va all'intero; i risultati compaiono dopo il primo ingrediente scritto.
