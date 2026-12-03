# Fase 5 — Inserimento da testo e da link

> **Progettata**: 2026-12-03 · **Riferimenti**: SPEC §6.2 (RF-10…16), §12, §13, CA-07, CA-08, CA-09, CA-14 · ARCHITETTURA §4.3, §4.4 · D20, D23, D24, D34, D53, D54, D57, D59, D67, D88 · fase 0b (`docs/verifiche/03-prova-ia-api.md`)
>
> Obiettivo: le prime funzioni IA in produzione. Da "Aggiungi" si incolla il testo di una ricetta o il link di una pagina: l'IA la struttura e apre la revisione precompilata, con gli ingredienti nuovi già classificati da confermare. Se l'IA non è disponibile o il tetto di spesa è raggiunto, resta la compilazione a mano. Generazione, varianti e pagina del consumo IA: fase 6.

## Scelte di impostazione (2026-12-03)

| Tema | Scelta |
|---|---|
| Interfaccia | **Prima un mockup**: "Incolla testo", "Incolla link", attesa, errori e tetto, revisione precompilata con l'avviso "preparata dall'IA" |
| Tetto di spesa | **Anticipato a questa fase**: spesa del mese, avviso all'80%, blocco al 100% con ripiego sulla compilazione a mano [D53, D59]; la pagina del consumo resta alla fase 6 (D93) |
| Link con dati schema.org/Recipe | **IA sui dati della pagina**: i dati strutturati (puliti, pochi token) passano all'IA, che struttura le righe e converte le unità; senza IA, conversione semplice da correggere a mano. CA-09 aggiornato di conseguenza (D94) |
| Ingredienti nuovi proposti dall'IA | **Riepilogo unico** in cima alla revisione: proposte di famiglia e proprietà da confermare tutte insieme o una alla volta [D23, D34] (D95) |

Scelte tecniche (Claude):
- `ai/strutturaRicetta` (fase 0b, fornitore e modello da `AI_FORNITORE`/`AI_MODELLO` [D88]) riceve come contesto i nomi delle varianti dell'elenco, così riusa quelli esistenti invece di inventarne [ARCHITETTURA §4.3];
- la classificazione proposta per gli ingredienti nuovi indica anche la **categoria**, per poter creare una famiglia nuova senza chiederla a mano; la famiglia proposta si collega a quella esistente con lo stesso nome (o sinonimo);
- **tetto**: spesa del mese (fuso di Roma) sommata da `ai_usage`; tetto (3 €) e cambio dollaro/euro in `ai/config.ts`; il controllo avviene sul server prima di ogni chiamata;
- **import da link** nel modulo `import/` [ARCHITETTURA §4.4]: solo http/https verso indirizzi pubblici (niente indirizzi interni), limiti di tempo, dimensione e reindirizzamenti; ricerca del JSON-LD `Recipe` (anche dentro `@graph`); se manca, estrazione del testo principale e strutturazione; la ricetta si salva con origine `web` e link d'origine;
- l'attesa (20–60 secondi, come nella prova 0b) mostra cosa sta succedendo; la funzione sul server ha un tempo massimo adeguato;
- parsing di JSON-LD e controlli degli indirizzi sono logica pura con test, su pagine d'esempio salvate nel progetto.

## Passi

### 1. Mockup e decisioni (Claude → approvazione utente)
- Mockup su telefono e tablet; registrazione di D93–D95, CA-09 aggiornato in `SPEC.md`.

### 2. Tetto di spesa (Claude)
- Spesa del mese da `ai_usage`, soglie 80% e 100%, controllo prima di ogni chiamata; test.

### 3. Incolla testo (Claude)
- Azione server (sessione, tetto, `strutturaRicetta` con i nomi dell'elenco); pagina "Incolla testo" → revisione precompilata con riepilogo degli ingredienti nuovi [CA-07].

### 4. Incolla link (Claude)
- Modulo `import/` (scaricamento sicuro, JSON-LD `Recipe`, testo principale) con test; pagina "Incolla link" → revisione precompilata con il link d'origine [CA-09].
- Link di social (Instagram, TikTok, Facebook) [D96]: tentativo di leggere la didascalia dalla pagina; se manca o è incompleta, istruzioni per copiarla e passaggio a "Incolla testo" con il link come fonte.

### 5. Chiavi IA in produzione (utente, guidato da Claude)
- Variabili `OPENAI_API_KEY` (e, se si vuole poter cambiare fornitore, `ANTHROPIC_API_KEY`) su Vercel, solo lato server; prova reale in produzione.

### 6. Verifica e pubblicazione (Claude + utente)
- Test automatici; prove reali in locale con testi e link veri (costo di qualche centesimo); controllo a schermo; collaudo dell'utente; pubblicazione.

## Criteri di completamento
- CA-07: da un testo incollato la revisione si apre precompilata e modificabile; nulla si salva senza conferma
- CA-09 (aggiornato): da un link con dati schema.org la revisione si apre precompilata e il link d'origine resta con la ricetta
- CA-08 e CA-14 (blocco): con l'IA non disponibile o il tetto raggiunto, messaggio chiaro e compilazione a mano
- Build, lint e test verdi; chiavi IA configurate; pubblicato in produzione

## Stato
- [x] 1 (mockup approvato il 2026-12-03: tavole "Fase 5 · Inserimento da testo e da link"; D93–D95) · [x] 2 · [x] 3 · [x] 4 · [x] 5 · [x] 6

## Esito (2026-12-03)
- Passi 1–6 completati; chiavi IA configurate su Vercel dall'utente; pubblicato in produzione.
- Decisioni nuove: D93 (tetto anticipato), D94 (IA anche sui dati schema.org, CA-09 aggiornato), D95 (riepilogo degli ingredienti nuovi), D96 (link dei social: tentativo e istruzioni; "da foto o screenshot" tra le proposte future).
- Prove reali in sviluppo: testo (paccheri alla 'nduja, 25 s, 2 proposte di ingredienti nuovi) e link (carbonara di GialloZafferano, 23 s, passaggi ripuliti); spesa complessiva sotto i 5 centesimi.
- Correzioni emerse: apostrofo tipografico uniformato nei nomi; conversione senza IA anche con la quantità in fondo alla riga; riquadri a tutta larghezza della revisione spostati sopra la griglia (su tablet sparivano, anche nella fase 1).
