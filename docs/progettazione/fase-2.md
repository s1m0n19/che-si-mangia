# Fase 2 — Gestione degli ingredienti

> **Progettata**: 2026-12-01 · **Riferimenti**: SPEC §6.7 (RF-62), §8.3, §10.1 · ARCHITETTURA §3.2 · D23, D34, D38, D64, D69, D86, D87, D89, D90
>
> Obiettivo: da Impostazioni si consulta e si corregge l'elenco degli ingredienti (famiglie, varianti, proprietà, sinonimi), senza più passare da migrazioni. Oggi gli ingredienti si possono solo aggiungere dalla revisione. Base fissa: fase 3. Stile di cucina, export e consumo IA: fasi 6–7.

## Scelte di impostazione (2026-12-01)

| Tema | Scelta |
|---|---|
| Interfaccia | **Prima un mockup** (telefono e tablet) sulla tavola dei mockup; si costruisce dopo l'ok |
| Correzioni | **Base + sposta e unisci**: nomi, categoria, proprietà, sinonimi, aggiungi, elimina; spostare una variante in un'altra famiglia; unire due doppioni |
| Eliminare un ingrediente usato | **Bloccato**: si vedono le ricette che lo usano e si può sostituirlo con un altro (= unisci) |
| Navigazione | **Ricerca + categorie**: ricerca su nomi e sinonimi sopra l'elenco delle 16 categorie, con famiglie e varianti |

Scelte tecniche (Claude):
- proprietà della variante a tre valori: **"come la famiglia"**, sì, no [D34]; cambiando la famiglia cambiano tutte le varianti che ereditano, e la scheda lo dice prima di salvare;
- famiglia e **variante generica** restano allineate [D89]: rinominare la famiglia rinomina la generica; la generica non si sposta né si elimina da sola;
- **unire** A in B: le righe delle ricette passano a B, i sinonimi di A e il nome di A diventano sinonimi di B, A sparisce; contatori d'uso ricalcolati. Tutto in un'unica scrittura atomica (`db.batch`);
- **spostare** una variante: cambia famiglia; le proprietà ereditate seguono la nuova famiglia, quelle esplicite restano;
- una famiglia si elimina solo se nessuna sua variante è usata; con lei spariscono le sue varianti;
- i nomi restano unici tra varianti, famiglie e sinonimi (confronto senza accenti e maiuscole), con le stesse regole della revisione;
- regole di modifica e di unione nella logica pura di `domain/`, con test; scritture con azioni server protette da `richiediSessione()`.

## Passi

### 1. Mockup della gestione (Claude → approvazione utente)
- Telefono e tablet: Impostazioni con la voce Ingredienti; elenco per categoria con ricerca; scheda di una famiglia (nome, categoria, proprietà, varianti); scheda di una variante (nome, proprietà a tre valori, sinonimi, "usata in N ricette", sposta, unisci, elimina).

### 2. Regole di modifica (Claude)
- In `domain/`: controllo di nomi e sinonimi, coerenza delle proprietà, effetti di sposta e unisci, con test.

### 3. Letture e scritture (Claude)
- Elenco per categoria con conteggi d'uso; ricette che usano una variante; modifica di famiglia, variante e sinonimi; aggiunta di famiglia e variante; sposta; unisci; elimina.

### 4. Pagine (Claude)
- Impostazioni con le sue sezioni (le altre restano "in arrivo" con la loro fase); elenco degli ingredienti; schede costruite sul mockup approvato.

### 5. Verifica e pubblicazione (Claude + utente)
- Test automatici; prova delle scritture sul ramo `dev` (anche unione con ricette di esempio); controllo a schermo su telefono e tablet, chiaro e scuro; collaudo dell'utente; pubblicazione.

## Criteri di completamento
- Si trova un ingrediente per nome o sinonimo e lo si corregge (nome, categoria, proprietà, sinonimi)
- Si aggiungono famiglie e varianti; si sposta una variante; si uniscono due doppioni e le ricette seguono
- Un ingrediente usato non si elimina: si vedono le ricette che lo usano
- Build, lint e test verdi; pubblicato in produzione

## Stato
- [x] 1 (mockup approvato il 2026-12-01: tavole "Fase 2 · Gestione ingredienti") · [x] 2 · [x] 3 · [x] 4 · [x] 5

## Esito (2026-12-02)
- Passi 1–5 completati; collaudo dell'utente sul ramo `dev` superato; pubblicato in produzione.
- Scelte prese in costruzione: salvataggio esplicito ("Salva modifiche") nelle schede, così il cambio di una proprietà di famiglia passa sempre dall'avviso sulle varianti che la ereditano; su telefono le varianti compaiono come etichette sotto la famiglia; da schermo grande elenco e scheda affiancati.
