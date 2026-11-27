# Fase 0b — Prova IA via API

> **Progettata**: 2026-11-25 · **Riferimenti**: `ARCHITETTURA.md` §4.3, §8 · `kit-prova-ia.md` · `docs/verifiche/02-prova-ia.md` · SPEC §13, Q-02 · D78, D80
>
> Decisioni di impostazione: D81 (prova), D82–D85 (struttura della ricetta), D86–D87 (classificazione degli ingredienti).
>
> Obiettivo: costruire il modulo `ai/` definitivo per i compiti di ricetta e confermare (o smentire) via API la scelta di OpenAI come fornitore, con le istruzioni di sistema reali e risposte in JSON strutturato.

## Scelte di impostazione (2026-11-25)

| Tema | Scelta |
|---|---|
| Esecuzione | **Script da terminale** che esegue tutte le prove su entrambi i modelli; nessuna interfaccia di prova nell'app |
| Modulo `ai/` | **Definitivo** per i compiti provati (interfaccia, 2 fornitori, schemi, ritentativo, registro costi). Tetto di spesa (avviso/blocco): fase 6 |
| Materiale | **Preparato da Claude**, compresi testi "in stile quaderno" verosimili, con le risposte attese per la strutturazione |
| Modelli | **Solo fascia media**: Claude Sonnet 5.5 e il modello medio OpenAI (nome e prezzi da verificare) [D78] |
| Valutazione | Strutturazione: **Claude**, confronto con le risposte attese (all'utente solo i casi dubbi). Ricette: **utente**, alla cieca |
| Dove si valuta | **Pagina privata su claude.ai** con risposte X/Y e griglia; i punteggi si salvano e Claude li legge per il resoconto |
| Ripetizioni | **Una** esecuzione per richiesta e modello |
| Prova in cucina | **No**: decisione sulla sola lettura |

## Prerequisiti (utente)

- [x] Chiave API **OpenAI** (platform.openai.com) con limite di spesa mensile basso (es. 5 $)
- [x] Chiave API **Anthropic** (console.anthropic.com) con limite di spesa mensile basso (es. 5 $)
- [x] Chiavi salvate in `.env.local` (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`), mai in chat

Costo stimato della prova: **sotto 1 €** per entrambi i fornitori (ARCHITETTURA §8); rivisto dopo la prova di fumo: **circa 1–2 $** in tutto.

## Passi

### 1. Modelli e prezzi (Claude) — fatto il 2026-11-25
- Verificare nomi esatti, prezzi per token e supporto alle risposte strutturate dei due modelli di fascia media.
- Prezzi in configurazione (non nel codice), come richiesto da ARCHITETTURA §4.3.

**Esito** (chiavi verificate con l'elenco dei modelli di entrambi gli account; prezzi dalle pagine ufficiali, fascia standard, per milione di token):

| Fornitore | Modello scelto | Ingresso | Ingresso in cache | Uscita | Note |
|---|---|---|---|---|---|
| OpenAI | `gpt-6.2-sol` | 2,00 $ | 0,10 $ | 10,00 $ | Fascia media più recente (sopra: `gpt-6.2-astra` 8/40 $; sotto: `gpt-6.1-terra` 1/5 $, `gpt-6-luna` 0,10/0,50 $). Sostituisce "GPT-6.1 Sol" del kit, a parità di prezzo |
| Anthropic | `claude-sonnet-5-5` | 2,00 $ | 0,10 $ | 10,00 $ | Fascia media (sopra: Opus 5.5 4/20 $; sotto: Haiku 5.5 0,10/0,50 $). Risposte strutturate con `output_config.format` |

I due modelli hanno **lo stesso prezzo**: il confronto è solo sulla qualità. Il supporto OpenAI alle risposte strutturate con schema rigoroso si verifica con una chiamata reale al passo 3.

### 2. Struttura della ricetta (Claude → revisione utente)
- In `domain/`: tipi e schemi di convalida per **ricetta strutturata**, **idee** e **variante**, coerenti con SPEC §8 e ARCHITETTURA §3.1: portata (7 valori), porzioni, tempi, righe ingrediente con *quantità + unità* **oppure** *quantità testuale*, facoltativo, valore originale per le unità convertite, passaggi.
- Per la strutturazione: per ogni ingrediente, nome, famiglia e proprietà proposte (glutine, lattosio, carne/pesce, origine animale).
- È la struttura che userà anche il database dalla fase 1: **la si rivede insieme prima di procedere**.

### 3. Modulo `ai/` (Claude) — fatto il 2026-11-26
- Interfaccia unica con le funzioni `strutturaRicetta`, `proponiIdee`, `generaRicetta`, `creaVariante` [ARCHITETTURA §4.3].
- Due implementazioni intercambiabili (OpenAI, Anthropic), scelte da configurazione.
- Risposta in JSON conforme allo schema, convalidata dal server; un solo ritentativo, poi errore chiaro.
- Tabella `ai_usage` (data, compito, fornitore, modello, token in/out, costo stimato, durata) con migrazione; registrazione di ogni chiamata.
- Test automatici sulle parti senza rete: calcolo del costo, convalida delle risposte, ritentativo (con fornitore simulato).

**Esito**: modulo in `src/ai/` (`esegui.ts` controllo + ritentativo + registrazione; `fornitori/` OpenAI Responses API con `zodTextFormat`, Anthropic Messages API con `zodOutputFormat` e ripiego lato server `fallbacks: "default"`); stesso livello di ragionamento per entrambi (`medium` strutturazione, `high` generazione); migrazione `0001_ai_usage`. Prova di fumo reale (`scripts/prova-ia/fumo.ts`, una strutturazione per fornitore): **entrambi rispettano lo schema rigoroso al primo tentativo**; OpenAI 23 s e 0,015 $, Claude 10 s e 0,020 $.

Osservazioni da usare nelle istruzioni del passo 4:
- formati di pasta: "ditalini" (Claude) vs "ditalino" (OpenAI) → i formati di pasta mantengono il nome d'uso al plurale;
- unità non ammesse ("1 mestolo") finiscono correttamente nella quantità a testo;
- proprietà discutibili (parmigiano con o senza lattosio) → criterio esplicito nelle istruzioni;
- costo per chiamata più alto della stima iniziale (1,5–2 centesimi per strutturazione): la prova completa resta sotto i 2 $.

### 4. Istruzioni di sistema (Claude) — fatto il 2026-11-26
- Testo in `src/ai/istruzioni.ts`, anteprima esatta in `docs/verifiche/anteprima-istruzioni.md`. Approvate dall'utente; la **forma** delle ricette si rivede dopo la prova, su esempi reali (stesse istruzioni per entrambi i modelli: non influisce sulla scelta).
- Istruzioni reali per ciascun compito, derivate dalle istruzioni comuni del kit (§2) e da SPEC §13.3: base fissa, stile di cucina, restrizioni, richiesta di precisione.
- Base fissa e stile di prova: quelli del kit.

### 5. Materiale di prova (Claude)
- Testi e risposte attese in `scripts/prova-ia/materiale/`, anteprima in `docs/verifiche/materiale-prova.md`.

| Gruppo | Contenuto | Valuta |
|---|---|---|
| **S** · Strutturazione (10) | 3 testi "in stile quaderno" (abbreviazioni, dosi vaghe, passaggi sommari); 3 testi di pagine web senza dati strutturati; 2 ricette in inglese con unità americane (cups, °F, oz); 2 testi misti (facoltativi, "q.b.", ingredienti composti) | Claude, con risposte attese |
| **C** · Classici (6) | Test T1, T2, T4, T5, T6, T7 del kit | Utente |
| **I** · Idee + ricetta (5) | T3 del kit + 4 richieste con ingredienti e filtri diversi, di cui una **senza glutine** e una con tempo stretto | Utente |
| **V** · Varianti (3) | T8 del kit + 2 varianti di ricette strutturate | Utente |

Totale: 20 strutturazioni (controllate da Claude) e 28 risposte di ricetta (valutate dall'utente).

### 6. Esecuzione (Claude) — fatto il 2026-11-26
- 58 prove su 58 riuscite al primo tentativo, nessun ripiego di modello; costo totale 1,55 $. Un'interruzione di rete ha fatto ritentare l'SDK per 33 minuti: aggiunto un tempo massimo di 4 minuti per chiamata con un solo ritentativo.
- Pagina di valutazione alla cieca: https://claude.ai/artifact/PMFRZUnpoyEvtVP24HDvtm (punteggi nel database della pagina, raccolta `valutazioni`).
- Script `scripts/prova-ia` che esegue tutto il materiale su entrambi i modelli, salva le risposte grezze e misura tempi e costi (anche in `ai_usage`, sul ramo `dev`).
- Assegnazione X/Y casuale **per ogni prova**; la corrispondenza resta in un file locale non pubblicato fino alla fine della valutazione.

### 7. Valutazione — fatto il 2026-11-27
- Strutturazione: OpenAI 6 correzioni, Claude 1. Ricette: nessun errore grave, griglia alla pari, preferenze 9 a 4 per Claude (voti completi su 7 prove, sola preferenza sulle altre 7).
- **Claude**: confronto delle strutturazioni con le risposte attese (errori che richiederebbero una correzione in revisione: ingredienti, quantità, unità, conversioni, facoltativi, passaggi, famiglie e proprietà); casi dubbi mostrati all'utente.
- **Utente**: pagina privata su claude.ai con le risposte X/Y affiancate e la griglia del kit (dosi e tempi, tradizione, tecnica, ⚠️ errore grave), più **creatività** per idee e varianti (osservazione emersa nella prova manuale).

### 8. Decisione e chiusura (Claude + utente) — fatto il 2026-11-27
- Esito e decisione in `docs/verifiche/03-prova-ia-api.md`: OpenAI `gpt-6.2-sol` predefinito, cambiabile con `AI_FORNITORE` / `AI_MODELLO` [D88]. Forma delle ricette confermata dall'utente dopo aver visto gli esempi reali.
- Regole: per le ricette, quella del kit §5 (errori gravi → dosi e tempi → tradizione → tecnica); per la strutturazione, il modello con **meno correzioni**. Fornitori diversi per compiti diversi solo se la differenza lo giustifica (raddoppia chiavi e manutenzione).
- Resoconto in `docs/verifiche/03-prova-ia-api.md`; nuova decisione nel registro (la prima libera dopo D87); chiusura di **Q-02** in SPEC e ARCHITETTURA; fornitore predefinito impostato in configurazione.

## In parallelo (residuo della fase 0)
- [ ] Ramo Neon per ogni anteprima su Vercel (Preview) e verifica con un ramo di prova.

## Criteri di completamento
- Modulo `ai/` con due fornitori funzionanti, risposte convalidate e costi registrati in `ai_usage`
- Struttura della ricetta approvata
- Prova eseguita, valutata e documentata; fornitore scelto (nuova decisione) e Q-02 chiusa
- Build, lint e test verdi

## Stato
- [x] Prerequisiti · [x] 1 · [x] 2 · [x] 3 · [x] 4 · [x] 5 · [x] 6 · [x] 7 · [x] 8 — **fase 0b completata il 2026-11-27** (resta in parallelo il database per le anteprime)
