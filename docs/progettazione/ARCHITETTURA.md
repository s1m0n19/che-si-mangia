# Che si mangia? — Architettura tecnica

> **Versione** 1.0 · **Data** 2026-11-23 · **Riferimento funzionale**: `SPEC.md` v1.3
>
> **Convenzioni**: **[D*n*]** decisione confermata (registro `docs/esplorazione/DECISIONI.md`); **[D79]** indica le scelte tecniche proposte nella bozza e approvate in blocco il 2026-11-23 · **[APERTA]** da risolvere.
>
> Questo documento descrive *come* costruire l'app; *cosa* deve fare resta in `SPEC.md`. Nessun codice è stato scritto.

---

## 1. Stack

| Livello | Scelta | Motivazione |
|---|---|---|
| Linguaggio | **TypeScript** | Unico linguaggio per interfaccia, server e logica; il più adatto allo sviluppo assistito dall'IA |
| Framework | **Next.js** [D70] | Il più diffuso e documentato, nativo su Vercel |
| Hosting | **Vercel** (Hobby) [D60] | App + funzioni lato server, HTTPS, anteprime automatiche |
| Database | **Neon** (Postgres, piano gratuito) [D60] | Nessuna pausa manuale, si risveglia da solo |
| Accesso ai dati | **Drizzle** [D72] | Leggero, vicino all'SQL, adatto al serverless, gestisce le migrazioni |
| Login | **Better Auth** con account Google [D71] | Utenti e sessioni nel proprio database; regola "un solo account" semplice da applicare |
| Interfaccia | **Tailwind CSS** + componenti accessibili personalizzabili (es. shadcn/ui) [D73] | Stile "caldo da ricettario" con variabili di colore e caratteri; componenti accessibili pronti |
| PWA | Manifest + service worker con **guscio in cache** [D75] | Installabile; si apre subito anche con rete lenta |
| Test | Test automatici **mirati sulle regole** [D77] (strumento: es. Vitest [D79]) | Coprono la logica critica con poco sforzo |
| Codice e pubblicazione | **GitHub privato + Vercel automatico** [D76] | Storico e backup del codice; anteprima per ogni modifica |

Versioni precise delle librerie: da fissare all'avvio dello sviluppo, scegliendo le ultime stabili [APERTA].

## 2. Architettura logica

```
┌──────────────────────────── Browser (PWA) ────────────────────────────┐
│  Interfaccia (Next.js/React, Tailwind)                                │
│  Copia locale dei dati (ricette, ingredienti, impostazioni)           │
│  Motore di ricerca + porzioni/arrotondamenti (logica pura, testata)   │
│  Schermo sempre acceso (Wake Lock) · Service worker (guscio in cache) │
└───────────────▲───────────────────────────────────────┬───────────────┘
                │ dati iniziali / aggiornamenti         │ salvataggi, IA, import
┌───────────────┴───────────────────────────────────────▼───────────────┐
│  Next.js su Vercel (funzioni lato server)                             │
│  Login (Better Auth, 1 account) · Lettura/scrittura dati (Drizzle)    │
│  Modulo IA (unico punto di contatto col fornitore) + tetto di spesa   │
│  Modulo import (lettura pagine web) · Export / ripristino             │
└───────┬──────────────────────────┬───────────────────────────┬────────┘
        │                          │                           │
   ┌────▼─────┐             ┌──────▼──────┐             ┌──────▼──────┐
   │ Neon     │             │ Fornitore   │             │ Siti di     │
   │ Postgres │             │ IA          │             │ ricette     │
   └──────────┘             └─────────────┘             └─────────────┘
```

### Moduli del codice [D79]

| Modulo | Responsabilità | Dipende da |
|---|---|---|
| `domain/` | Logica pura: corrispondenza ingredienti, restrizioni, esclusioni, ordinamento, ricalcolo e arrotondamenti, conversione unità. **Nessuna dipendenza da framework o database** | — |
| `data/` | Schema Drizzle, migrazioni, letture/scritture | Neon |
| `ai/` | Adattatore unico verso il fornitore IA, prompt, schemi di risposta, conteggio dei costi, tetto di spesa | Fornitore IA |
| `import/` | Lettura pagine, estrazione schema.org/Recipe, ripiego sull'IA | `ai/` |
| `auth/` | Configurazione Better Auth, controllo dell'account autorizzato | `data/` |
| `export/` | Export completo, export schema.org, ripristino | `data/` |
| `app/` | Pagine, componenti, flussi (Next.js) | tutti |

Tenere `domain/` separato e puro è la scelta che rende possibili i test mirati e, in futuro, l'offline.

## 3. Modello dati

Schema **concettuale** in Postgres [D79]. I nomi sono indicativi; tipi e indici si definiscono in fase di sviluppo.

### 3.1 Ricette
| Tabella | Campi principali |
|---|---|
| `recipe` | id, titolo, portata (enum, 7 valori [D66]), porzioni_riferimento, tempo_preparazione_min, tempo_cottura_min, note [D85], preferito, origine (manuale/web/ia), link_origine, ricetta_di_partenza_id, creata_il, modificata_il, aperta_il |
| `recipe_ingredient` | id, recipe_id, posizione, gruppo (nullabile) [D83], variant_id, quantità (numero, nullabile), unità (enum: g, ml, cucchiaio, cucchiaino, pezzo, spicchio, foglia, fetta, rametto, pizzico; nullabile) [D82], quantità_testo (es. "q.b.", nullabile), valore_originale (nullabile) [D67], nota (nullabile) [D84], facoltativo |
| `recipe_step` | id, recipe_id, posizione, testo |
| `tag`, `recipe_tag` | Tag liberi e associazione molti-a-molti |

Regola: una riga ingrediente ha **o** quantità + unità **o** quantità_testo [D58, D67].

### 3.2 Ingredienti
| Tabella | Campi principali |
|---|---|
| `ingredient_family` | id, nome, categoria [D89], glutine, lattosio, carne_pesce, origine_animale (valori predefiniti) |
| `ingredient_variant` | id, family_id, nome, glutine / lattosio / carne_pesce / origine_animale (**nullabili: null = eredita dalla famiglia**) [D34], contatore_uso [D38] |
| `ingredient_synonym` | id, variant_id *oppure* family_id, testo (es. "zucchina", "zucchino") [D69]; l'elenco iniziale lega i sinonimi alle varianti [D89] |

I 14 allergeni UE (Evoluzione) si aggiungeranno come ulteriori colonne o come tabella di proprietà [APERTA, da decidere quando servirà].

### 3.3 Impostazioni e stato
| Tabella | Contenuto |
|---|---|
| `pantry_staple` | Base fissa: elenco di variant_id; la variante generica vale per tutta la famiglia [D37, D92] |
| `settings` | Riga unica: testo sullo stile di cucina, tetto di spesa IA (3 €) [D59], data ultimo export (per il promemoria) |
| `cooking_state` | recipe_id, giorno, porzioni scelte, ingredienti spuntati, passaggi spuntati [D31]. Valido solo per il giorno corrente |
| `ai_idea` | Idee e ricette generate e non salvate, parametri della richiesta, creata_il; eliminate dopo 7 giorni [D56] |
| `ai_usage` | Una riga per chiamata IA: data, compito, modello, token in/out, costo stimato. Serve per avviso e blocco del tetto [D53] |
| Tabelle di Better Auth | Utente, sessioni, account collegato |

"Stasera manca…" non si salva: vive solo nella ricerca in corso [D79].

## 4. Flussi tecnici

### 4.1 Caricamento e aggiornamento dei dati [D79]
- All'apertura il browser riceve una **copia completa** di ricette, ingredienti, sinonimi, base fissa e impostazioni. Stima: meno di 1–2 MB anche con centinaia di ricette.
- La copia si aggiorna quando l'app torna in primo piano e dopo ogni salvataggio, confrontando un numero di versione o una data di ultima modifica.
- Le scritture passano sempre dal server (funzioni Next.js). Il server è l'unica fonte di verità; non esiste modifica offline nell'MVP.
- "In corso oggi" si legge dal server all'apertura e al ritorno in primo piano: è sufficiente per il passaggio telefono → tablet.

### 4.2 Ricerca per ingredienti (nel browser) [D74]
Implementa `SPEC.md` §11 nel modulo `domain/`:
1. Disponibili = dichiarati ∪ base fissa − "stasera manca".
2. Per ogni ricetta: righe coperte (variante, famiglia generica, altra variante con avviso), mancanti essenziali, facoltativi ignorati.
3. Esclusioni (famiglia/variante [D64]), restrizioni sugli essenziali, "ometti X" sui facoltativi [D62].
4. Raggruppamento (0 mancanti / 1–2 / scartate) e ordinamento [D63].
5. Ricalcolo delle porzioni con arrotondamenti "da cucina" [D65].

Si esegue a ogni tasto: con centinaia di ricette richiede pochi millisecondi.

### 4.3 IA [D79]
- **Unico adattatore** (`ai/`) con poche funzioni: `strutturaRicetta`, `proponiIdee`, `generaRicetta`, `creaVariante`, `generaElencoIngredienti`. Cambiare fornitore significa riscrivere solo questo modulo [D54].
- **Risposte strutturate**: ogni chiamata chiede una risposta in JSON conforme a uno schema, convalidata dal server prima dell'uso. Le risposte non valide si ritentano una volta, poi si segnala l'errore.
- **Contesto** inviato: base fissa, ingredienti, filtri, restrizioni, testo sullo stile, richiesta di precisione [D35, D36]; per la strutturazione, anche i nomi delle varianti esistenti più simili, così da riusarle invece di crearne di nuove.
- **Tetto di spesa**: prima di ogni chiamata si somma la spesa del mese da `ai_usage`. All'80% l'interfaccia mostra un avviso; al 100% le funzioni IA si disattivano fino al mese successivo [D53]. I prezzi per token sono in configurazione, non nel codice.
- **Chiave API** solo nelle variabili d'ambiente di Vercel.
- **Errori e indisponibilità**: messaggio chiaro e ripiego sulla compilazione manuale (RNF-05).

### 4.4 Import da link [D79]
1. Il server scarica la pagina con limiti di tempo e dimensione.
2. Cerca i dati strutturati schema.org/Recipe (JSON-LD). Se li trova, li passa a `strutturaRicetta` (pochi token, righe e unità strutturate meglio); se l'IA non è disponibile, li converte con regole semplici da correggere in revisione [D94].
3. Altrimenti estrae il testo principale della pagina e lo passa a `strutturaRicetta`.
4. Il risultato va in revisione, con il link d'origine.

**Sicurezza**: si accettano solo indirizzi http/https pubblici (niente indirizzi interni o locali), con limite di reindirizzamenti, dimensione e tempo.

### 4.5 Login [D71]
- Better Auth con provider Google.
- L'indirizzo dell'account autorizzato è in una variabile d'ambiente: qualunque altro account viene rifiutato prima di creare la sessione [D50].
- Sessione lunga (mesi) su ogni dispositivo.
- Apple ed email: non necessari nell'MVP, aggiungibili in seguito [D79].

### 4.6 Modalità cucina
- Screen Wake Lock richiesto all'apertura della modalità cucina e **di nuovo** quando la pagina torna visibile. Se non è supportato, l'app mostra un messaggio discreto.
- Spunte e porzioni salvate su `cooking_state` dopo ogni modifica (con breve ritardo per raggruppare le scritture).

### 4.7 PWA [D75]
- Manifest con nome, icone, colori del tema; installabile su Android, iPad e desktop.
- Il service worker mette in cache il guscio dell'app (pagine, stili, script, caratteri). I dati restano online.
- È la base per l'offline completo in Evoluzione.

## 5. Export e ripristino (Q-06)

### 5.1 File dati completo [D79]
```json
{
  "formato": "che-si-mangia-export",
  "versione": 1,
  "esportatoIl": "2026-11-23T10:00:00.000Z",
  "dati": {
    "ricette": [ … ],
    "ingredienti": { "famiglie": [ … ], "varianti": [ … ], "sinonimi": [ … ] },
    "tag": [ … ],
    "baseFissa": [ … ],
    "impostazioni": { "stileCucina": "…", "tettoEur": 3 }
  }
}
```
- Schema e controlli in `domain/esportazione.ts` (nomi dei campi in camelCase, come nel codice).
- **Versionato**: il campo `versione` permette di convertire i file vecchi nelle versioni future dell'app.
- **Esclusi**: stato di cottura, idee IA, consumi IA, lista della spesa (fase 8; il ripristino la svuota), dati di login.
- Formato **JSON** leggibile, con gli identificativi originali per preservare i collegamenti (varianti, ricette di partenza).

### 5.2 Ripristino [D79]
- Convalida del file (formato, versione, struttura) prima di toccare i dati.
- **Sostituzione completa** dell'archivio in un'unica transazione: se qualcosa fallisce, non cambia nulla. Prima c'è una conferma esplicita.
- Nessuna fusione con dati esistenti nell'MVP.

### 5.3 Export schema.org
- Un file JSON-LD con un oggetto `Recipe` per ricetta (nome, ingredienti come testo, passaggi, tempi, porzioni, categoria).
- Famiglie e proprietà non sono rappresentabili: formato "con perdita", accettato [D52].

## 6. Sicurezza e privacy

| Tema | Misura |
|---|---|
| Accesso | Un solo account Google autorizzato; ogni funzione lato server verifica la sessione |
| Segreti | Chiave IA, credenziali Google e database solo nelle variabili d'ambiente di Vercel |
| Import | Protezione da indirizzi interni, limiti di dimensione/tempo |
| IA | Solo dati di cucina, nessun dato personale [RNF-16]; tetto di spesa |
| Dati | HTTPS ovunque; backup del database a cura di Neon + export manuale |

## 7. Test [D77]

Test automatici sul modulo `domain/` e su export/ripristino, ricavati dai criteri di accettazione di `SPEC.md`:

| Area | Criteri coperti |
|---|---|
| Corrispondenza e classificazione | CA-01, CA-02, CA-03, CA-04 |
| Restrizioni e facoltativi | CA-05, CA-17 |
| Esclusioni | CA-19 |
| Porzioni e arrotondamenti | CA-06, CA-18 |
| Export / ripristino | CA-15 |

Gli altri criteri (IA, import, login, modalità cucina) si verificano a mano a ogni rilascio, con una lista di controllo [D79].

## 8. Protocollo di prova dell'IA (Q-02)

La prova si svolge in **due fasi** [D78]:
1. **Ora, a mano**: confronto culinario nelle app di chat con il kit `docs/progettazione/kit-prova-ia.md` (criteri: dosi e tempi, fedeltà alla tradizione, tecnica e chiarezza).
2. **All'inizio dello sviluppo, via API**: stessi prompt dall'app, con le istruzioni di sistema reali, più i test di strutturazione descritti sotto.

**Esito fase 1 (2026-11-23)**: migliore **ChatGPT** → OpenAI è il fornitore di riferimento, da confermare nella fase 2 [D80]. Resoconto: `docs/verifiche/02-prova-ia.md`.

- **Candidati** [D78]: **fornitori diversi, fascia media**: Claude Sonnet 5.5 e il modello medio OpenAI (es. GPT-6.1 Sol; prezzi e nome da verificare). L'obiettivo è l'**affidabilità in cucina**, non il risparmio: i costi sono comunque di pochi centesimi per ricetta. Durante la fase 2 servono due chiavi API; l'adattatore `ai/` deve quindi avere fin dall'inizio due implementazioni intercambiabili.
- **Materiale di prova** [D79]:
  - 10 testi di ricette reali, di cui almeno 3 dal quaderno o scritti a mano, 3 pagine web senza dati strutturati e 2 in inglese con unità americane;
  - 5 richieste di idee e ricette con ingredienti e filtri diversi, di cui una con "senza glutine";
  - 3 varianti di ricette strutturate.
- **Criteri di valutazione**:

  | Criterio | Come si valuta |
  |---|---|
  | Strutturazione corretta | Ingredienti, quantità, facoltativi, passaggi: errori da correggere in revisione |
  | Famiglie e proprietà | Assegnazioni corrette per gli ingredienti nuovi |
  | Conversione unità | Valori metrici corretti |
  | Precisione delle ricette | Dosi, tempi, passaggi seguibili alla lettera |
  | Rispetto dei vincoli | Ingredienti, restrizioni, tempo |
  | Tempo di risposta e costo | Misurati dall'app (`ai_usage`) |

- **Regola di decisione**: per la generazione di ricette vale la regola del kit (§5: errori gravi, poi dosi e tempi, poi tradizione e tecnica). Per la strutturazione si sceglie il modello che richiede meno correzioni in revisione. Usare fornitori diversi per compiti diversi è possibile, ma solo se la prova lo giustifica, perché raddoppia chiavi e manutenzione.
- **Costo della prova via API**: stimato sotto 1 € per entrambi i fornitori; costo reale 1,55 $.

**Esito fase 2 (2026-11-27)**: parità sulla griglia del kit, preferenze 9 a 4 e strutturazione più accurata per Claude Sonnet 5.5; l'utente sceglie comunque **OpenAI `gpt-6.2-sol`** come predefinito, riservandosi di cambiare in ogni momento [D88]. Resoconto: `docs/verifiche/03-prova-ia-api.md`.

## 9. Repository, ambienti e pubblicazione [D76]

- **Repository privato su GitHub**. Verrà creato solo su tua richiesta, all'avvio dello sviluppo.
- **Vercel** collegato al repository: ogni modifica genera un'anteprima, il ramo principale va in produzione.
- **Ambienti** [D79]:
  - produzione (database Neon principale);
  - anteprime e sviluppo locale su un **ramo separato del database Neon**, per non toccare i dati veri.
- **Variabili d'ambiente**: chiave IA, credenziali Google, indirizzo autorizzato, stringa di connessione al database, segreto di Better Auth.
- **Migrazioni** del database gestite con Drizzle e applicate prima di ogni pubblicazione.

## 10. Piano di sviluppo

| Fase | Contenuto | Riferimento SPEC |
|---|---|---|
| **0 · Fondamenta** | Repository, progetto Next.js, Vercel, Neon, login con account autorizzato, stile di base, PWA (guscio) | §15, D60, D70–D76 |
| **0b · Prova IA** | Modulo `ai/`, protocollo §8, scelta del modello | Q-02 |
| **0c · Elenco ingredienti** | Generazione una tantum con l'IA e revisione | D55 |
| **1** | Archivio + revisione/modulo manuale | §6.1, §6.2 |
| **2** | Ingredienti (famiglie, varianti, proprietà, sinonimi) | §8.3 |
| **3** | Ricerca per ingredienti, base fissa, filtri, restrizioni (`domain/` + test) | §6.3, §11 |
| **4** | Pagina ricetta, porzioni, modalità cucina, "in corso oggi" | §6.5, §6.6 |
| **5** | Strutturazione da testo, import da link | §6.2, §12 |
| **6** | Generazione, "Altre idee", cronologia, varianti, tetto di spesa | §6.4, §13 |
| **7** | Export, ripristino, invio ricetta, promemoria | §6.8, §14 |
| **8** | Lista della spesa dai mancanti, "Sorprendimi", sostituzioni | §16 Evoluzione, D101 |
| **9** | Inserimento da foto o screenshot, difficoltà e attrezzatura | §16, D96, D101 |
| **10** | Consultazione offline | §16, RNF-14, D101 |

Al termine di ogni fase l'app è pubblicata e utilizzabile per quello che contiene.

## 11. Questioni aperte

- Versioni precise di Next.js, Better Auth, Drizzle e degli altri strumenti, da fissare all'avvio.
- Rappresentazione dei 14 allergeni UE (Evoluzione).
- ~~Esito della prova dell'IA~~ → chiuso: OpenAI `gpt-6.2-sol` predefinito, cambiabile con `AI_FORNITORE` / `AI_MODELLO` [D88] (`docs/verifiche/03-prova-ia-api.md`).
