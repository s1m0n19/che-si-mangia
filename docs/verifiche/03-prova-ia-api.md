# Prova IA — fase 2 (via API)

> **Date** 2026-11-26 (esecuzione) · 2026-11-27 (valutazione) · **Riferimenti**: `docs/progettazione/fase-0b.md`, `kit-prova-ia.md`, `docs/verifiche/02-prova-ia.md` (fase 1), decisioni D78, D80, D81
>
> Materiale: `docs/verifiche/materiale-prova.md` · Istruzioni: `docs/verifiche/anteprima-istruzioni.md`

## Impostazione

| | OpenAI | Anthropic |
|---|---|---|
| Modello | `gpt-6.2-sol` | `claude-sonnet-5-5` |
| Prezzo (per milione di token, ingresso/uscita) | 2 $ / 10 $ | 2 $ / 10 $ |
| Ragionamento | `medium` strutturazione, `high` generazione | uguale |

Stesse istruzioni di sistema dell'app, risposte in JSON strutturato con lo stesso schema, una sola esecuzione per prova. Ricette valutate dall'utente alla cieca (X/Y casuali per prova); strutturazioni confrontate da Claude con risposte attese preparate prima della prova.

## Esito

### Affidabilità tecnica
- **58/58** prove riuscite al **primo tentativo** per entrambi: schema e regole sempre rispettati, nessun ritentativo, nessun ripiego di modello.

### Strutturazione (10 testi, valutata da Claude)

| | OpenAI | Claude |
|---|---|---|
| Correzioni necessarie in revisione | **6** | **1** |
| Classificazione ingredienti | corretta | corretta |

OpenAI tende a convertire cucchiai e cucchiaini in g/ml anche quando l'unità è ammessa (con precisioni fittizie come 2,3 g), e a mantenere alla lettera titoli e frasi della fonte (titolo del blog, "per 6 (gita del 25 aprile)"); in un caso ha trasformato un'alternativa dichiarata in un ingrediente. Claude ha aggiunto una volta un passaggio di buon senso non presente nel testo. Dettaglio per testo in appendice.

### Ricette (14 prove, valutate dall'utente alla cieca)

**Errori gravi**: nessuno segnalato per nessuno dei due.

**Griglia del kit** (7 prove con voti completi: C1–C6, I1):

| Criterio | OpenAI | Claude |
|---|---|---|
| Dosi e tempi | 4,43 | 4,29 |
| Tradizione | 4,14 | 4,14 |
| Tecnica e chiarezza | 4,43 | 4,43 |
| Creatività (solo I1) | 4 | 5 |

Differenza su dosi e tempi 0,14 (≤ 0,3): per la regola del kit (§5) **parità**; tradizione e tecnica identiche.

**Preferenza complessiva** (tutte le 14 prove):

| Gruppo | OpenAI | Claude | Pari |
|---|---|---|---|
| Classici (C1–C6) | 3 | 2 | 1 |
| Idee + ricetta (I1–I5) | 0 | **5** | 0 |
| Varianti (V1–V3) | 1 | 2 | 0 |
| **Totale** | **4** | **9** | **1** |

### Tempi e costi medi per chiamata

| Compito | OpenAI | Claude |
|---|---|---|
| Strutturazione | 27 s · 0,022 $ | 10 s · 0,026 $ |
| Classici | 52 s · 0,034 $ | 27 s · 0,041 $ |
| Idee / ricetta | 24 s · 0,015 $ | 17 s · 0,026 $ |
| Varianti | 52 s · 0,029 $ | 25 s · 0,044 $ |
| **Totale prova (29 chiamate)** | **0,66 $** | **0,90 $** |

Claude è circa **due volte più veloce**; costa circa il 35% in più per chiamata, ma in valore assoluto la differenza è di 1–2 centesimi per ricetta: con l'uso stimato resta lontano dal tetto di 3 €/mese.

## Lettura

- Sui **classici** i due modelli sono equivalenti: la superiorità tecnica di ChatGPT osservata nella prova manuale **non si conferma** con le istruzioni reali dell'app.
- Sulle **idee** — la funzione "Proponimi qualcosa di nuovo" — Claude è stato preferito in tutte e 5 le prove; anche la creatività, che nella prova manuale favoriva ChatGPT, qui va a Claude.
- Sulla **strutturazione** Claude richiede molte meno correzioni ed è più fedele alle unità e ai testi d'origine.
- Claude risponde in circa metà del tempo, cosa che conta davanti al frigo.

Applicando le regole decise in progettazione (kit §5 per le ricette: parità, quindi contano le preferenze; per la strutturazione: meno correzioni), **Claude Sonnet 5.5 risulta preferibile su tutti i compiti** (proposta di Claude; la decisione è sotto). Non c'è un compito in cui OpenAI sia nettamente migliore, quindi non è giustificato usare fornitori diversi per compiti diversi.

## Decisione (2026-11-27)

L'utente sceglie **OpenAI `gpt-6.2-sol`** come fornitore predefinito, riservandosi di passare in ogni momento a un altro fornitore o modello [D88]. Per renderlo possibile senza modifiche al codice:

- `AI_FORNITORE` = `openai` (predefinito) oppure `anthropic`;
- `AI_MODELLO` = uno dei modelli elencati con il loro prezzo in `src/ai/config.ts` (es. `claude-sonnet-5-5`, `claude-opus-5-5`, `gpt-6.2-astra`); se manca o non è noto si usa il predefinito del fornitore;
- su Vercel basta cambiare le variabili e ripubblicare; per un modello nuovo si aggiunge una riga con il suo prezzo in `src/ai/config.ts`.

Q-02 è chiusa.

## Limiti

- Campione piccolo: una sola esecuzione per prova; voti completi solo su 7 prove (per le altre 7 è registrata solo la preferenza).
- Durante la valutazione Claude ha descritto all'utente alcune abitudini dei due modelli emerse dai primi testi di strutturazione, prima della valutazione alla cieca: possibile, anche se improbabile, influenza sul riconoscimento delle risposte.
- Nessuna ricetta cucinata: decisione sulla sola lettura (D81).
- I modelli evolvono: l'adattatore `ai/` resta con due implementazioni, e la prova si può ripetere con `scripts/prova-ia/esegui-prova.ts`.

## Appendice — strutturazione testo per testo

| Testo | OpenAI | Claude |
|---|---|---|
| S1 ragù | 0 | 0 |
| S2 torta di mele | 1 — olio di semi come ingrediente facoltativo invece che nelle note | 1 — aggiunto "imburra e infarina lo stampo" |
| S3 polpette | 0 | 0 |
| S4 pasta alla Norma | 1 — titolo del blog | 0 |
| S5 risotto | 0 | 0 |
| S6 pollo alla cacciatora | 1 — cucchiai convertiti in ml | 0 |
| S7 cookies | 1 — "farina di frumento per tutti gli usi" | 0 |
| S8 pancake | 1 — cucchiai convertiti in grammi con precisione fittizia | 0 |
| S9 crostata | 0 | 0 |
| S10 insalata di riso | 1 — "per 6 (gita del 25 aprile)" nel titolo | 0 |
