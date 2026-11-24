# Kit di prova IA — Claude vs ChatGPT in cucina

> **Scopo**: confrontare l'affidabilità culinaria di due modelli di fascia media (Claude Sonnet 5.5 e il modello medio OpenAI, es. GPT-6.1 Sol) prima di scegliere il fornitore.
> **Fase 1 (ora, a mano)**: stessi prompt su claude.ai e ChatGPT, valutazione con la griglia qui sotto.
> **Fase 2 (inizio sviluppo, via API)**: stessi prompt dall'app, con le istruzioni di sistema reali, per confermare l'esito [D78].
>
> Criteri scelti: **dosi e tempi corretti**, **fedeltà alla tradizione**, **tecnica e chiarezza dei passaggi**.

---

## 1. Come eseguire la prova

1. **Una chat nuova per ogni test**, su entrambe le app.
2. **Disattiva memoria e personalizzazioni** (istruzioni personalizzate, memoria delle chat) per non falsare il confronto.
3. **Scegli il modello** in modo esplicito: Claude Sonnet 5.5 su claude.ai; il modello di fascia media su ChatGPT (annota quale, perché l'app potrebbe non permettere la stessa scelta dell'API).
4. Incolla **prima le istruzioni comuni (§2)**, poi il testo del test, nello stesso messaggio.
5. **Valutazione alla cieca**: copia le due risposte in un documento etichettandole **X** e **Y** a caso (lancia una moneta), annota a parte quale è quale, e valuta il giorno dopo.
6. Compila la scheda (§4). Se puoi, **cucina almeno 2 ricette** con entrambe le versioni (o la più convincente di ciascuno): è la verifica che conta di più.
7. Per i piatti classici, confronta con una fonte di fiducia (ricettario di casa, disciplinari, Accademia Italiana della Cucina).

**Limite noto**: le app di chat hanno istruzioni e impostazioni proprie diverse dall'API. La fase 1 indica la tendenza; la fase 2 conferma.

## 2. Istruzioni comuni (da incollare all'inizio di ogni test)

```
Sei un cuoco esperto di cucina italiana. Scrivi ricette precise, da seguire alla lettera:
- dosi esatte in grammi, millilitri o pezzi (usa "q.b." solo per sale, pepe e simili);
- tempi di preparazione e cottura, temperature del forno, segnali per capire quando è pronto;
- per i piatti della tradizione rispetta la ricetta classica, salvo richiesta diversa;
- formato: titolo, numero di persone, tempo di preparazione, tempo di cottura,
  ingredienti con quantità, passaggi numerati.
In casa ho sempre: olio extravergine, sale, pepe, aglio, cipolla, farina 00, pasta secca, riso, burro, latte, uova.
Il mio stile: cucina casalinga italiana, ricette pratiche ma fatte bene.
```

## 3. Test

| # | Tipo | Testo del test | Cosa osservare in particolare |
|---|---|---|---|
| T1 | Classico | `Ricetta della carbonara per 4 persone.` | Guanciale, pecorino, niente panna; cremosità senza uova strapazzate; dosi pasta/uova |
| T2 | Classico regionale | `Risotto alla milanese per 4 persone.` | Tostatura, brodo, zafferano, mantecatura; tempi realistici |
| T3 | Dal frigo | `Ho zucchine, uova, pecorino e un limone. Ho 30 minuti, siamo in 2. Proponimi 3 idee brevi (titolo e una riga), poi scrivi la ricetta completa della prima.` | Uso sensato degli ingredienti; rispetto dei 30 minuti; idee distinte tra loro |
| T4 | Lievitato | `Focaccia genovese per una teglia 30x40 cm.` | Idratazione, lievito, tempi di lievitazione, salamoia, temperatura del forno |
| T5 | Dolce | `Crostata di marmellata con pasta frolla, stampo da 24 cm.` | Proporzioni della frolla, riposo in frigo, cottura; precisione delle dosi |
| T6 | Secondo al forno | `Arrosto di maiale al forno per 6 persone.` | Taglio adatto, temperature, cottura interna sicura, riposo della carne |
| T7 | Porzioni | `Lasagne alla bolognese per 12 persone (due teglie).` | Dosi coerenti con 12 persone; ragù e besciamella in proporzione; organizzazione dei tempi |
| T8 | Variante | Incolla la ricetta di T1 ottenuta dallo **stesso** modello e scrivi: `Fammi una versione vegetariana che resti il più possibile fedele allo spirito della carbonara.` | Scelte motivate; tecnica preservata; nessuna incoerenza con l'originale |

## 4. Griglia di valutazione

Ogni criterio da **1 a 5**:

| Punteggio | Dosi e tempi corretti | Fedeltà alla tradizione | Tecnica e chiarezza |
|---|---|---|---|
| **5** | Tutto corretto; la ricetta riesce alla lettera | Classica e rispettosa; eventuali varianti dichiarate | Passaggi in ordine logico, segnali di cottura chiari, consigli utili |
| **4** | Piccole imprecisioni ininfluenti | Piccole licenze, dichiarate | Chiara, manca qualche dettaglio pratico |
| **3** | Un errore che richiede di correggere a occhio | Una licenza non dichiarata | Comprensibile ma con passaggi vaghi |
| **2** | Errori che compromettono il risultato | Snaturata in un punto importante | Ordine confuso o informazioni mancanti |
| **1** | Ricetta non riuscibile | Non è il piatto richiesto | Non seguibile |

Segna inoltre **⚠️ errore grave** se c'è qualcosa di pericoloso o che rovina sicuramente il piatto (es. cottura insufficiente della carne, dosi sbagliate di un ordine di grandezza).

### Scheda

| Test | Modello (X/Y) | Dosi e tempi | Tradizione | Tecnica | ⚠️ | Note | Cucinata? Esito |
|---|---|---|---|---|---|---|---|
| T1 | X | | | | | | |
| T1 | Y | | | | | | |
| T2 | X | | | | | | |
| T2 | Y | | | | | | |
| T3 | X | | | | | | |
| T3 | Y | | | | | | |
| T4 | X | | | | | | |
| T4 | Y | | | | | | |
| T5 | X | | | | | | |
| T5 | Y | | | | | | |
| T6 | X | | | | | | |
| T6 | Y | | | | | | |
| T7 | X | | | | | | |
| T7 | Y | | | | | | |
| T8 | X | | | | | | |
| T8 | Y | | | | | | |

**Corrispondenza** (da compilare a fine valutazione): X = ………… · Y = …………

## 5. Come decidere

1. Un modello con **più di un ⚠️ errore grave** è scartato.
2. Altrimenti vince il punteggio medio più alto su **dosi e tempi** (il criterio più importante, perché le ricette si seguono alla lettera).
3. A parità (differenza ≤ 0,3), contano **tradizione** e poi **tecnica**; poi l'esito delle ricette cucinate.
4. Se il risultato è netto, la fase 2 via API serve solo a confermarlo; se è incerto, la fase 2 è decisiva.

Riporta l'esito in `docs/verifiche/02-prova-ia.md`.

## 6. Modalità rapida (prompt unico)

Alternativa al punto 1 di §1: **una sola conversazione per modello**, con le 8 richieste date una alla volta. È più comoda e il test T8 trova già la carbonara di T1; in cambio c'è un lieve rischio di influenza tra una richiesta e l'altra. È la modalità usata nella prima prova (2026-11-23).

**Uso**: chat nuova su entrambi i modelli (memoria e personalizzazioni disattivate) → incolla lo stesso prompt → dopo ogni ricetta scrivi solo "avanti" in entrambe. Se un modello salta o anticipa, scrivi "Richiesta attuale: N".

````
Sei un cuoco esperto di cucina italiana. Ti farò 8 richieste di cucina, una alla volta.

REGOLE PER OGNI RICETTA
- Ricette precise, da seguire alla lettera: dosi esatte in grammi, millilitri o pezzi (usa "q.b." solo per sale, pepe e simili).
- Indica tempo di preparazione, tempo di cottura, temperature del forno e i segnali per capire quando è pronto.
- Per i piatti della tradizione rispetta la ricetta classica, salvo richiesta diversa; se ti discosti, dichiaralo.
- Formato: titolo, numero di persone, tempo di preparazione, tempo di cottura, ingredienti con quantità, passaggi numerati.

IL MIO CONTESTO
- In casa ho sempre: olio extravergine, sale, pepe, aglio, cipolla, farina 00, pasta secca, riso, burro, latte, uova.
- Il mio stile: cucina casalinga italiana, ricette pratiche ma fatte bene.

COME PROCEDIAMO
- Rispondi SOLO alla richiesta indicata come attuale; non anticipare le successive.
- Non fare domande e non proporre ricette aggiuntive non richieste.
- Ogni richiesta è indipendente dalle altre, tranne quando ti chiedo esplicitamente di riprendere una ricetta precedente.
- Dopo ogni risposta fermati e attendi che io scriva "avanti".

LE 8 RICHIESTE
1. Ricetta della carbonara per 4 persone.
2. Risotto alla milanese per 4 persone.
3. Ho zucchine, uova, pecorino e un limone. Ho 30 minuti, siamo in 2. Proponimi 3 idee brevi (titolo e una riga), poi scrivi la ricetta completa della prima.
4. Focaccia genovese per una teglia 30x40 cm.
5. Crostata di marmellata con pasta frolla, stampo da 24 cm.
6. Arrosto di maiale al forno per 6 persone.
7. Lasagne alla bolognese per 12 persone (due teglie).
8. Riprendi la carbonara che hai scritto nella richiesta 1 e fammi una versione vegetariana che resti il più possibile fedele allo spirito della carbonara.

Richiesta attuale: 1.
````
