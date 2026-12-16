# Che si mangia? — Specifiche funzionali

> **Versione** 1.7 · **Data** 2026-12-03 · **Stato**: sviluppo avviato (fasi 0–4 completate); nessuna questione aperta di progettazione
>
> Fonti: `docs/esplorazione/01…09-*.md` (dettaglio di ogni fase), `docs/esplorazione/DECISIONI.md` (registro delle decisioni) e `docs/verifiche/01-verifiche-preliminari.md` (costi IA, hosting, schermo sempre acceso).
>
> **Novità v1.1**: tetto di spesa IA fissato a 3 €/mese; hosting orientato su Vercel + Neon + libreria di login; requisito iPadOS 18.4+ per lo schermo sempre acceso nell'app installata; chiuse Q-03, Q-04, Q-05.
>
> **Novità v1.2**: chiuse le regole funzionali Q-07…Q-14 (facoltativi e restrizioni, ordinamento, esclusioni, arrotondamenti, unità di misura, portate, avviso allergie, proposte minori). Restano aperte solo Q-01 (stack), Q-02 (fornitore IA) e Q-06 (formato di export).
>
> **Novità v1.3**: architettura approvata (`docs/progettazione/ARCHITETTURA.md` v1.0): chiuse Q-01 (Next.js, Better Auth, Drizzle, Tailwind) e Q-06 (export JSON versionato). Q-02 ora prevede un confronto Claude vs OpenAI sull'affidabilità culinaria (`docs/progettazione/kit-prova-ia.md`).
> **Novità v1.4**: struttura della ricetta precisata in vista dell'IA (D82–D85): pezzi con nome tra le unità, gruppi di ingredienti facoltativi, nota di preparazione per riga, note della ricetta.
> **Novità v1.7**: tetto di spesa anticipato (D93); import da link con IA anche sui dati schema.org, CA-09 aggiornato (D94); ingredienti nuovi in un riepilogo unico (D95); link di social con tentativo e istruzioni, foto come proposta futura (D96).
>
> **Novità v1.6**: ricetta che chiede la variante generica coperta da qualsiasi variante della famiglia (§11.2, D91); base fissa fatta di varianti, con proposta iniziale (D92).
>
> **Novità v1.5**: classificazione degli ingredienti (lattosio naturale, casi ambigui: D86–D87); chiusa Q-02, fornitore IA OpenAI cambiabile da configurazione [D88].
> Mockup esplorativi: tavola "Che si mangia? – Confronto stili" (privata) — https://claude.ai/artifact/2gQt3xTAEEGKi2qbDF4X3D
>
> **Convenzioni del documento**
> - **[D*n*]** rimanda a una decisione confermata del registro.
> - **[PROPOSTA]** indica una regola suggerita ma non ancora confermata.
> - **[APERTA]** indica una questione da risolvere.
> - **[MVP] / [EVO] / [FUT]** indicano il livello di priorità (MVP, Evoluzione, Idee future).

---

## Indice

1. Visione e obiettivi
2. Contesto e problemi da risolvere
3. Ambito e requisiti esclusi
4. Utente e scenari d'uso
5. Funzionalità per area
6. Requisiti funzionali dettagliati
7. Requisiti non funzionali
8. Organizzazione delle ricette e delle informazioni
9. Flussi di utilizzo principali
10. Navigazione e indicazioni UX
11. Regole di gestione e ricerca degli ingredienti
12. Creazione e modifica delle ricette
13. Integrazione con IA e servizi esterni
14. Conservazione, backup ed esportazione
15. Vincoli tecnici e operativi
16. MVP ed evoluzioni
17. Criteri di accettazione
18. Decisioni progettuali e motivazioni
19. Questioni aperte
20. Fasi successive

---

## 1. Visione e obiettivi

**Visione.** Un assistente di cucina personale **con memoria e comodo da usare ai fornelli**. Parte dalla domanda "cosa cucino con quello che ho?", propone ricette dal proprio archivio o generate su misura, e conserva ciò che vale la pena rifare.

**Obiettivi**
1. Decidere in fretta cosa cucinare con gli ingredienti disponibili.
2. Scoprire e generare ricette nuove (anche varianti delle proprie) quando mancano le idee.
3. Conservare in un unico archivio strutturato le ricette di qualunque provenienza (scritte a mano, dal web, dall'IA).
4. Seguire una ricetta in cucina senza attrito: dosi ricalcolate, spunte, schermo sempre acceso.
5. Restare un progetto **sostenibile**: semplice da usare, da mantenere e da far crescere, con costi minimi.

**Principi guida**
- **Poche funzioni, ma impeccabili.**
- Ogni dato raccolto deve servire a qualcosa di concreto (ricerca, filtri, cucina, IA).
- L'app deve restare **utilizzabile anche senza IA**.
- Uso personale: nessuna complessità multiutente, social o enterprise.

## 2. Contesto e problemi da risolvere

Oggi, per decidere cosa cucinare, l'utente consulta più siti o chiede a un'IA. Problemi emersi:

| Problema | Come lo affronta l'app |
|---|---|
| Ricette sparse tra siti, chat e memoria | Archivio unico, con inserimento e import rapidi |
| Le chat con l'IA **non conservano nulla** | Salvataggio in un gesto e cronologia delle idee (7 giorni) |
| Le chat con l'IA sono **scomode in cucina** | Modalità cucina dedicata |
| "Cosa faccio con quello che ho?" richiede ricerche manuali | Ricerca per ingredienti con base fissa e filtri |
| Si cucina spesso per **ospiti**, con porzioni ed esigenze variabili | Ricalcolo porzioni e restrizioni alimentari al momento |

## 3. Ambito e requisiti esclusi

### Nell'ambito
- Web app personale, **monoutente**, usata da telefono, tablet e PC [D1, D3].
- Archivio di ricette, ricerca per ingredienti, generazione e varianti con IA, modalità cucina, import ed export.

### Esclusi esplicitamente

| Escluso | Motivo |
|---|---|
| Funzioni social, multiutente, commerciali | Uso personale [D1] |
| Catalogo esterno precaricato | Si preferiscono fonti di fiducia |
| Dispensa virtuale completa | Manutenzione eccessiva, rischio abbandono |
| Ricerca basata sulle quantità | Complessità sproporzionata [D10] |
| Note personali, diario delle preparazioni, voto 1–5, stato "da provare/provata" | Modello essenziale [D16] |
| Raccolte e menù | Bastano tag e ricerca [D19] |
| Timer nell'app | Si usano quelli di telefono o forno |
| Comandi vocali in cucina, informazioni nutrizionali | Non necessari |
| Import da foto, pianificazione settimanale, stampa ottimizzata | Non selezionati |
| Export Markdown, export automatico periodico | Non necessari |
| Server proprio, accesso solo da rete privata | Manutenzione / incompatibile con l'uso fuori casa |

## 4. Utente e scenari d'uso

**Utente unico.** Cucina in modo variabile e **spesso per ospiti**. Ha tempo molto variabile nei giorni feriali e **segue le ricette alla lettera**: le ricette devono quindi essere precise. Non ha vincoli alimentari permanenti, ma gli servono restrizioni al momento per gli ospiti.

| # | Scenario | Frequenza | Dispositivo |
|---|---|---|---|
| S1 | **Davanti al frigo**: decidere ora con ciò che c'è | **La più alta** | Telefono |
| S2 | **Pomeriggio, fuori casa**: cosa faccio stasera? posso ancora comprare qualcosa | Media | Telefono |
| S3 | **Mentre cucino**: seguire dosi e passaggi | A ogni cottura | Tablet o PC |
| S4 | **Weekend, con calma**: idee nuove, cucinare per ospiti | Settimanale | Qualsiasi |
| S5 | **Inserire o importare** una ricetta trovata o conosciuta | Settimanale all'inizio, poi meno | PC o telefono |
| S6 | **Ospite con restrizioni**: "cosa preparo per 6, uno celiaco, con quello che ho?" | Occasionale | Telefono |

## 5. Funzionalità per area

| Area | Funzionalità | Livello |
|---|---|---|
| **Archivio** | Ricette con modello essenziale, portata + tag, preferito (cuore), ricerca per nome, filtri | MVP |
| **Inserimento** | Testo libero strutturato dall'IA → revisione; compilazione manuale | MVP |
| **Import** | Da link (dati strutturati del sito, ripiego sull'IA) → revisione | MVP |
| **Ingredienti** | Famiglie, varianti, proprietà; elenco iniziale generato dall'IA e rivisto | MVP |
| **Ricerca per ingredienti** | Base fissa, "stasera manca", fattibili + mancano 1–2, filtri | MVP |
| **Restrizioni** | Senza glutine, senza lattosio, vegetariano, vegano | MVP |
| | 14 allergeni UE completi | EVO |
| **IA** | Generazione (3–4 idee → ricetta), varianti, strutturazione; cronologia 7 giorni | MVP |
| **Porzioni** | Ricalcolo automatico delle dosi | MVP |
| **Modalità cucina** | Pagina unica, due colonne su tablet/PC, spunte, schermo acceso, stato giornaliero | MVP |
| | Quantità mostrate nei passaggi | EVO |
| | Più ricette "in corso" contemporaneamente | FUT |
| **Dati** | Export completo + schema.org/Recipe, ripristino da file | MVP |
| **Condivisione** | Inviare una ricetta (testo) | MVP |
| **Altro** | Consultazione offline; testo/voce libera per gli ingredienti; sostituzioni; lista della spesa dai mancanti; "Sorprendimi"; difficoltà e attrezzatura | EVO |
| | Stagionalità | FUT |

## 6. Requisiti funzionali dettagliati

### 6.1 Archivio ricette
- **RF-01** L'app conserva ricette con i campi del §8.1 [D15].
- **RF-02** Ogni ricetta ha una **portata obbligatoria** da un elenco fisso e zero o più **tag liberi** [D14]. Inserendo un tag, l'app propone quelli già usati (autocompletamento) [D69].
- **RF-03** Una ricetta può essere segnata come **preferita** (cuore) [D16].
- **RF-04** La sezione Ricette mostra una lista compatta (titolo, portata, tempo totale, cuore), con ricerca per nome e filtri rapidi per portata, preferiti e tag [D45].
- **RF-05** Le ricette importate dal web conservano il **link d'origine** [D21].

### 6.2 Inserimento e modifica
- **RF-10** "Aggiungi" offre tre ingressi: **incolla testo**, **incolla link**, **compila a mano**. Tutti portano alla **schermata di revisione** [D57].
- **RF-11** Con "incolla testo", l'IA propone titolo, portata, porzioni, tempi, ingredienti (quantità, unità, variante, famiglia, facoltativo) e passaggi [D20].
- **RF-12** Nella revisione si può correggere ogni campo prima di salvare. Gli ingredienti nuovi mostrano la famiglia e le proprietà proposte dall'IA, da confermare [D23, D34].
- **RF-13** Se l'IA non è disponibile, la revisione si compila interamente a mano [D24].
- **RF-14** Salvando una ricetta modificata (o una variante IA) si sceglie tra **"Aggiorna questa"** e **"Salva come nuova"**. La nuova ricetta mantiene un riferimento all'originale [D17].
- **RF-15** Le quantità non numeriche ("q.b.", "un pizzico") si salvano come testo libero [D58].
- **RF-16** Le unità non metriche delle ricette importate o generate ("1 cup", "2 tazze", "oz") vengono convertite in unità metriche durante la strutturazione; nella revisione il valore originale resta visibile accanto a quello convertito [D67].

### 6.3 Ricerca per ingredienti ("Cosa cucino?")
- **RF-20** Gli ingredienti si inseriscono con **autocompletamento**, mostrando prima quelli usati più spesso [D7, D38].
- **RF-21** La **base fissa** (impostazioni) è sempre considerata disponibile. Durante la ricerca si può segnare **"stasera manca…"** senza modificare la base [D8, D37].
- **RF-22** I risultati sono divisi in **"Fattibili subito"** e **"Manca qualcosa"** (1–2 ingredienti essenziali mancanti), con l'elenco di cosa manca [D9].
- **RF-23** Filtri combinabili: **tempo massimo**, **portata**, **numero di persone**, **ingredienti da escludere**, **restrizioni** [D12, D33].
- **RF-24** Il filtro "numero di persone" **ricalcola le dosi** dei risultati e non esclude ricette [D18].
- **RF-25** Il filtro tempo non ha un valore predefinito.
- **RF-26** Regole di corrispondenza: §11.

### 6.4 Generazione e varianti con IA
- **RF-30** In "Cosa cucino?" il pulsante **"Proponimi qualcosa di nuovo"** genera **3–4 idee brevi** (titolo + una riga), a partire da ingredienti, filtri e contesto (§13.3) [D13, D25].
- **RF-31** Scegliendo un'idea si genera la **ricetta completa e precisa** (dosi esatte, tempi, passaggi dettagliati) [D36].
- **RF-32** La ricetta generata si può cucinare subito, salvare (passando dalla revisione) o scartare.
- **RF-33** Le idee e ricette generate e non salvate restano in una **cronologia per 7 giorni**, raggiungibile da "Cosa cucino?" ("Idee recenti") [D26, D44, D56].
- **RF-34** Da ogni ricetta dell'archivio si può chiedere una **variante** in linguaggio naturale ("vegetariana", "per 8", "senza glutine", "con quello che ho"). Il risultato passa dalla revisione e poi da RF-14 [D22].
- **RF-35** L'IA viene chiamata **solo su richiesta esplicita**, mai automaticamente durante la ricerca [D13].
- **RF-36** Dopo le idee, il pulsante **"Altre idee"** ne genera di nuove con gli stessi ingredienti e filtri, senza reimpostarli [D69].

### 6.5 Modalità cucina
- **RF-40** La pagina ricetta ha un pulsante **"Cucina"** che attiva la modalità cucina [D46].
- **RF-41** Layout a pagina unica con testo grande; su tablet/PC **due colonne** (ingredienti a sinistra, passaggi a destra) [D28].
- **RF-42** Spunta di ingredienti e passaggi; il passaggio corrente è evidenziato [D29].
- **RF-43** Porzioni regolabili con pulsanti grandi; dosi ricalcolate al volo [D46].
- **RF-44** **Schermo sempre acceso** finché la modalità cucina è aperta [D29].
- **RF-45** Spunte e porzioni restano salvate **fino a fine giornata** e sono visibili da tutti i dispositivi ("in corso oggi") [D31].
- **RF-46** Gli ingredienti facoltativi sono segnalati come tali. Con una restrizione attiva, un facoltativo che la viola appare barrato con l'indicazione "da omettere" [D62].
- **RF-47** Le quantità ricalcolate e arrotondate sono contrassegnate da un piccolo segno (regole in §11.5) [D65].

### 6.6 Home
- **RF-50** La sezione Cucino (home) mostra: il pulsante **"Cosa cucino?"**, le **ricette in corso oggi** e le ricette **aperte o aggiunte di recente** [D43].

### 6.7 Personalizzazione (Impostazioni)
- **RF-60** Gestione della **base fissa** [D37].
- **RF-61** **Testo libero sullo stile di cucina**, inviato all'IA come contesto [D35].
- **RF-62** Gestione dell'elenco ingredienti (famiglie, varianti, proprietà): consultazione e correzione.

### 6.8 Dati e condivisione
- **RF-70** **Export completo** in un file dati reimportabile [D52].
- **RF-71** **Export in formato schema.org/Recipe** [D52].
- **RF-72** **Ripristino** completo da file di export [D52].
- **RF-73** **Promemoria periodico** per l'export (es. mensile) [D52].
- **RF-74** **Inviare una ricetta** come testo tramite la condivisione del dispositivo [D41].

## 7. Requisiti non funzionali

| ID | Requisito |
|---|---|
| RNF-01 | **Monoutente**: un solo account autorizzato; qualunque altro accesso viene rifiutato [D50] |
| RNF-02 | Accesso con **account esistente** (Google/Apple o link via email) e sessione lunga su ogni dispositivo [D50] |
| RNF-03 | **Sincronizzazione** dei dati tra dispositivi (telefono, tablet, PC) |
| RNF-04 | **HTTPS** obbligatorio (necessario anche per lo schermo sempre acceso). Dispositivi di riferimento: Android, PC/Mac, iPad; sull'iPad lo schermo sempre acceso nell'app installata richiede **iPadOS 18.4+** [D61] |
| RNF-05 | **Utilizzabile senza IA**: archivio, ricerca, modalità cucina, inserimento manuale ed export funzionano anche con l'IA non disponibile o con il tetto raggiunto |
| RNF-06 | **Costo complessivo 0–5 €/mese** (hosting + IA) [D51] |
| RNF-07 | **Tetto di spesa IA: 3 €/mese**; avviso all'80%, blocco al 100% fino al mese successivo [D53, D59] |
| RNF-08 | **Responsive**: telefono (prioritario per decidere), tablet e PC (prioritari in cucina) |
| RNF-09 | **Accessibilità in cucina**: aree di tocco ampie (≥ 44 px, più grandi in modalità cucina), testo grande, contrasto adeguato |
| RNF-10 | **Tema chiaro/scuro automatico** in base al dispositivo [D47] |
| RNF-11 | **Ricerca per ingredienti rapida**: risultati aggiornati mentre si scrive, senza chiamate all'IA |
| RNF-12 | **Portabilità dei dati**: export completo e ripristino sempre disponibili |
| RNF-13 | **Sostituibilità del fornitore IA**: integrazione isolata in un solo punto [D54] |
| RNF-14 | **Predisposizione offline** (PWA installabile), anche se l'offline è in Evoluzione [D49] |
| RNF-15 | **Avviso di sicurezza sulle allergie**: i filtri "senza X" sono indicativi. Quando una restrizione è attiva compare una riga discreta sotto i risultati e nella ricetta: *"Indicazione basata sugli ingredienti: verifica le etichette dei prodotti confezionati e le contaminazioni."* [D68] |
| RNF-16 | **Privacy**: all'IA si inviano solo ingredienti, ricette, filtri e testo sullo stile di cucina; nessun dato personale identificativo |

## 8. Organizzazione delle ricette e delle informazioni

Modello **concettuale** (non è uno schema di database).

### 8.1 Ricetta
| Campo | Note |
|---|---|
| Titolo | Obbligatorio |
| Portata | Obbligatoria; elenco fisso: antipasto, primo, secondo, contorno, piatto unico, dolce, lievitati e pane [D66] |
| Tag | Liberi, zero o più |
| Porzioni di riferimento | Numero di persone per cui sono scritte le dosi |
| Tempo di preparazione | Minuti |
| Tempo di cottura | Minuti |
| Ingredienti | Elenco di *righe ingrediente* (§8.2) |
| Passaggi | Elenco ordinato di testi |
| Note | Testo libero facoltativo: consigli, conservazione, varianti dichiarate [D85] |
| Preferito | Sì/no |
| Origine | Manuale / web / IA (registrata, non mostrata in evidenza) |
| Link d'origine | Per le ricette importate |
| Ricetta di partenza | Riferimento all'originale, se salvata come variante |
| Date | Creazione, ultima modifica, ultima apertura (per "aperte di recente") |

### 8.2 Riga ingrediente
| Campo | Note |
|---|---|
| Ingrediente | Riferimento a una **variante** (§8.3) |
| Quantità | Numero + unità (g, ml, cucchiaio, cucchiaino, pezzo, oppure pezzi con nome: spicchio, foglia, fetta, rametto, pizzico; ricalcolabile) **oppure** testo libero ("q.b.") non ricalcolabile [D58, D67, D82] |
| Valore originale | Quantità e unità d'origine, se convertite in metrico (es. "1 cup") [D67] |
| Nota | Preparazione, facoltativa: "tritata finemente", "a temperatura ambiente" [D84] |
| Gruppo | Facoltativo: "Per la frolla", "Per il ripieno"; senza gruppi la ricetta è un elenco unico [D83] |
| Facoltativo | Sì/no |

### 8.3 Ingredienti: famiglie, varianti, proprietà
- **Famiglia**: concetto generico (*pomodoro*, *pasta*, *latte*).
- **Variante**: ingrediente specifico, appartenente a una famiglia (*pelati*, *ciliegini*, *pasta di riso*, *latte senza lattosio*).
- **Proprietà**, registrate **per variante** con valore predefinito ereditato dalla famiglia [D34]:
  - contiene glutine
  - contiene lattosio
  - di origine animale: carne/pesce (per "vegetariano")
  - di origine animale: qualsiasi (per "vegano")
  - [EVO] i 14 allergeni UE
- Criteri di classificazione: formaggi naturalmente privi di lattosio senza lattosio [D86]; ingredienti ambigui nel caso più restrittivo [D87]; formaggi mai carne/pesce, salumi senza lattosio tranne prosciutto cotto e affettati di pollo e tacchino, pangrattato senza lattosio [D90].
- Ogni ingrediente appartiene a una di 16 categorie (verdure, frutta, carne e salumi…) [D89].
- **Sinonimi** e forme singolari/plurali ("zucchina", "zucchine", "zucchino") riconosciuti come lo stesso ingrediente [D69].
- Frequenza d'uso, per ordinare l'autocompletamento [D38].
- Elenco iniziale generato una volta dall'IA e rivisto dall'utente [D55].

### 8.4 Altri dati
- **Impostazioni**: base fissa, testo sullo stile di cucina, account autorizzato, tetto di spesa IA.
- **Stato di cottura giornaliero**: ricetta, porzioni scelte, spunte; scade a fine giornata.
- **Idee IA recenti**: idee e ricette generate e non salvate, con i parametri della richiesta; scadono dopo 7 giorni.
- **Consumo IA**: spesa del mese corrente, per avviso e blocco.

## 9. Flussi di utilizzo principali

### F1 — Davanti al frigo (S1)
1. Home → **"Cosa cucino?"**.
2. Inserisco gli ingredienti con autocompletamento; se serve segno "stasera manca…".
3. Eventuali filtri: tempo, portata, persone, esclusioni, restrizioni.
4. Vedo "Fattibili subito" e "Manca qualcosa", aggiornati mentre scrivo.
5. Apro una ricetta → **"Cucina"** (→ F4).
6. Se nulla mi convince → F2.

### F2 — Proponimi qualcosa di nuovo
1. Da "Cosa cucino?" (ingredienti e filtri già impostati) → **"Proponimi qualcosa di nuovo"**.
2. L'IA restituisce 3–4 idee brevi.
3. Scelgo un'idea → ricetta completa.
4. Cucino subito (F4), salvo (→ revisione → archivio) o torno indietro. L'idea resta in "Idee recenti" per 7 giorni.

### F3 — Aggiungere una ricetta (S5)
1. **[+] Aggiungi** → scelgo: incolla testo / incolla link / compila a mano.
2. Testo → strutturazione IA. Link → lettura dei dati del sito (ripiego sull'IA). Manuale → modulo vuoto.
3. **Revisione**: correggo campi, ingredienti, famiglie e proprietà proposte.
4. Salvo.

### F4 — Cucinare (S3)
1. Pagina ricetta → **"Cucina"**.
2. Regolo le porzioni; spunto ingredienti e passaggi; lo schermo resta acceso.
3. Se chiudo o cambio dispositivo, ritrovo la ricetta in home ("In corso oggi") con lo stato intatto, fino a fine giornata.

### F5 — Variante di una mia ricetta
1. Pagina ricetta → "Crea variante" → descrivo la modifica.
2. L'IA genera la variante → revisione.
3. Scelgo "Aggiorna questa" o "Salva come nuova".

### F6 — Ospite con restrizioni (S6)
Come F1, attivando la restrizione (es. "senza glutine") e il numero di persone. L'interfaccia mostra l'avviso di sicurezza (RNF-15). In alternativa: F5 con "senza glutine".

### F7 — Backup e ripristino
1. Impostazioni → Esporta (file completo o schema.org).
2. Al promemoria periodico l'app suggerisce l'export.
3. Impostazioni → Ripristina da file.

## 10. Navigazione e indicazioni UX

### 10.1 Struttura [D42]
```
Cucino (home) ── Cosa cucino? ── risultati ── ricetta ── modalità cucina
                              └─ Proponimi qualcosa di nuovo / Idee recenti
Ricette ── lista + ricerca + filtri ── ricetta ── (Cucina | Modifica | Variante | Invia)
[+] Aggiungi ── testo | link | manuale ── revisione ── salva
Impostazioni ── base fissa · stile di cucina · ingredienti · export/ripristino · consumo IA · account
```
- Telefono: **barra in basso** con 4 voci. Tablet/PC: **barra laterale**.

### 10.2 Indicazioni
- **Home** riepilogativa: pulsante "Cosa cucino?" grande e in primo piano, poi "In corso oggi" e "Aperte di recente" [D43].
- **Risultati** raggruppati ("Fattibili subito", "Manca qualcosa" con i mancanti visibili), poi il blocco "Proponimi qualcosa di nuovo" e "Idee recenti".
- **Base fissa** richiamata in una riga discreta sotto gli ingredienti, con il link "Stasera manca…".
- **Revisione**: schermata centrale e unica per inserimento, import, generazione e modifica. Va progettata con particolare cura.
- **Modalità cucina**: testo grande, pulsanti ≥ 48 px, passaggio corrente evidenziato, completati barrati.
- **Tag**: autocompletamento dei tag già usati, per evitare duplicati [D69].
- **Ricette generate**: dopo le idee, pulsante "Altre idee" senza reimpostare i filtri [D69].
- **Restrizioni attive**: avviso di sicurezza discreto sotto i risultati e nella ricetta; ricette con facoltativi da omettere segnalate con "senza glutine se ometti: …" [D62, D68].

### 10.3 Stile grafico [D47]
- **Caldo da ricettario**: fondo crema, accento terracotta, titoli e nomi delle ricette in **serif**, testo in sans-serif, divisori leggeri. Pensato per funzionare **senza foto**.
- **Tema scuro** derivato dallo stesso stile (fondo caffè, testo crema, terracotta più chiara).
- Riferimento visivo: tavola dei mockup (righe "A · Caldo da ricettario": Home, Cosa cucino?, Home scura, Modalità cucina tablet). I mockup sono esplorativi, non definitivi.

## 11. Regole di gestione e ricerca degli ingredienti

### 11.1 Insieme disponibile
`Disponibili = ingredienti dichiarati ∪ base fissa − "stasera manca"`

### 11.2 Corrispondenza di un ingrediente della ricetta
Una riga ingrediente con variante **V** (famiglia **F**) è **coperta** se:
1. **V** è tra i disponibili, oppure
2. l'utente ha dichiarato la famiglia **F** in forma generica (es. "pomodoro"), oppure
3. è disponibile un'altra variante di **F**: la riga è coperta **con avviso** "variante diversa" (es. hai ciliegini, la ricetta chiede pelati) [D11].

Se **V** è la variante generica di **F** (la ricetta dice solo "olio", "pomodoro"), qualsiasi variante disponibile di **F** la copre **senza avviso** [D91].

### 11.3 Classificazione dei risultati
- Le righe **facoltative** non contano mai come mancanti.
- **Fattibili subito**: 0 ingredienti essenziali mancanti.
- **Manca qualcosa**: 1 o 2 ingredienti essenziali mancanti, elencati.
- Le ricette con più di 2 mancanti **non vengono mostrate** nella ricerca per ingredienti.
- Le **quantità sono ignorate** [D10].
- Ordinamento all'interno dei gruppi: prima meno mancanti, poi preferiti, poi tempo totale crescente [D63].

### 11.4 Filtri
- **Tempo**: preparazione + cottura ≤ tempo indicato.
- **Portata**: uguale a quella scelta.
- **Persone**: solo ricalcolo delle dosi, nessuna esclusione.
- **Esclusioni**: escludere una famiglia ("aglio") esclude tutte le sue varianti; escludere una variante ("aglio in polvere") esclude solo quella [D64].
- **Restrizioni**: la ricetta è esclusa se un ingrediente **essenziale** ha la proprietà vietata. Se la proprietà vietata è solo in ingredienti **facoltativi**, la ricetta resta tra i risultati con l'indicazione "senza glutine se ometti: crostini" e quegli ingredienti appaiono barrati in modalità cucina [D62].
- Con una restrizione attiva si mostra l'avviso di sicurezza (RNF-15) [D68].

### 11.5 Ricalcolo porzioni
`quantità mostrata = quantità × (persone scelte / porzioni di riferimento)`, solo per le quantità numeriche. Arrotondamenti "da cucina" [D65]:

| Unità | Arrotondamento |
|---|---|
| Pezzi e pezzi con nome (uova, zucchine, spicchi, foglie, fette, rametti, pizzichi) | All'intero più vicino (minimo 1) [D82] |
| Cucchiai, cucchiaini | Al mezzo più vicino |
| Grammi, millilitri | Sotto 100: multipli di 5 · da 100 in su: multipli di 10 |
| Testo libero ("q.b.") | Nessun ricalcolo |

Se il valore mostrato differisce dal calcolo esatto, accanto compare un piccolo segno di "arrotondato". Alle porzioni di riferimento si mostrano sempre i valori originali.

### 11.6 Elenco ingredienti
- Elenco iniziale generato una volta dall'IA (qualche centinaio di ingredienti comuni della cucina italiana) e rivisto dall'utente [D55].
- Gli ingredienti nuovi entrano durante la revisione, con famiglia e proprietà proposte dall'IA e confermate [D23, D34]. Senza IA, si assegnano a mano.

## 12. Creazione e modifica delle ricette

| Modalità | Ingresso | Elaborazione | Uscita |
|---|---|---|---|
| Testo libero | Testo scritto o incollato | IA → struttura | Revisione |
| Link | URL | Dati strutturati del sito (schema.org/Recipe); se mancano, IA sul contenuto della pagina | Revisione (con link d'origine) |
| Manuale | — | — | Revisione vuota |
| Generazione | Ingredienti + filtri + contesto | IA: 3–4 idee → ricetta completa | Modalità cucina, revisione o cronologia |
| Variante | Ricetta + richiesta in linguaggio naturale | IA | Revisione → aggiorna / salva come nuova |
| Modifica | Ricetta esistente | — | Revisione → aggiorna / salva come nuova |

Regole comuni:
- Nessuna ricetta entra nell'archivio senza passare dalla **revisione**.
- Le ricette generate devono essere **precise**: dosi esatte, tempi, passaggi dettagliati [D36].
- Le unità non metriche delle ricette importate o generate vengono convertite in unità metriche durante la strutturazione, con il valore originale visibile in revisione (RF-16) [D67].

## 13. Integrazione con IA e servizi esterni

### 13.1 Compiti dell'IA [D22]
| Compito | Quando | Livello |
|---|---|---|
| Strutturare testo / pagine importate | Inserimento, import senza dati strutturati | MVP |
| Proporre famiglia e proprietà degli ingredienti nuovi | Durante la strutturazione | MVP |
| Generare idee e ricette su misura | Su richiesta | MVP |
| Creare varianti | Su richiesta | MVP |
| Generare l'elenco iniziale degli ingredienti | Una tantum, prima dell'uso | MVP (attività preliminare) |
| Interpretare testo o voce libera per gli ingredienti | Ricerca | EVO |
| Sostituzioni | Ricerca e cucina | EVO |

### 13.2 Regole d'uso
- Solo su **richiesta esplicita** [D13].
- Servizio **a consumo** con tetto di spesa di **3 €/mese**: avviso all'80%, blocco al 100% [D27, D53, D59].
- Stima dei costi (verifiche preliminari): con un modello di fascia media ~0,70 $ in un mese tipo e ~1,75 $ nel primo mese di caricamento; il costo non è un vincolo nella scelta del modello.
- Chiave del servizio **solo lato server**.
- Fornitore scelto nella progettazione tecnica, integrazione **isolata e sostituibile** [D54].
- Comportamento in caso di errore o indisponibilità: messaggio chiaro e ripiego manuale (RNF-05).

### 13.3 Contesto inviato all'IA [D35]
- Base fissa.
- Ingredienti dichiarati, filtri e restrizioni attive.
- Testo libero sullo stile di cucina.
- Richiesta di **ricette precise** (dosi, tempi, passaggi).
- Per le varianti: la ricetta di partenza.
- Non vengono inviati: i preferiti né dati personali.

### 13.4 Altri servizi esterni
- **Pagine web** lette lato server per l'import da link.
- **Account esistente** (Google/Apple/email) per l'accesso.
- **Piattaforma gestita** per hosting e database.

## 14. Conservazione, backup ed esportazione

- **Database gestito** dal fornitore, con i suoi backup [D52].
- **Export manuale** completo, con **promemoria periodico** (es. mensile).
- **Formati**:
  - **file dati completo e reimportabile**, con ricette, ingredienti (famiglie, varianti, proprietà), tag e impostazioni;
  - **schema.org/Recipe**, per l'interoperabilità con altre app. Non contiene famiglie e proprietà: è un formato "con perdita" accettato.
- **Ripristino** completo da file dati nell'MVP.
- Da definire in progettazione tecnica (Q-06): formato **versionato** del file dati, per restare reimportabile nelle versioni future, ed esclusione dei dati temporanei (stato di cottura giornaliero, idee recenti).

## 15. Vincoli tecnici e operativi

| Vincolo | Origine |
|---|---|
| Sviluppo a cura dell'utente con forte supporto IA → stack **diffuso e ben documentato** | D48 |
| **Piattaforma gestita**: nessun server da mantenere | D49 |
| **Web app installabile (PWA)** | D49 |
| Backend minimo necessario per: chiamate IA, lettura pagine web, protezione delle chiavi | §13 |
| Database centrale sincronizzato tra dispositivi | RNF-03 |
| Budget **0–5 €/mese** → preferire piani gratuiti; verificarne i limiti (incluse le pause per inattività) | D51 |
| HTTPS (schermo sempre acceso tramite Screen Wake Lock API) | RNF-04 |
| Hosting orientato su **Vercel** (app + funzioni lato server) + **Neon** (Postgres gestito) + **libreria di login** con account Google; alternativa di riserva: Vercel + Supabase | D60 |
| Stack: TypeScript, Next.js, Better Auth, Drizzle, Tailwind (dettagli in `docs/progettazione/ARCHITETTURA.md`) | D70–D73 |

**Architettura di massima (orientamento):** PWA su Vercel → funzioni lato server (IA, import, autenticazione) → database Postgres su Neon. Con un archivio piccolo, la ricerca per ingredienti può girare nel browser (da valutare in progettazione tecnica). Neon sospende il calcolo dopo 5 minuti di inattività e lo riattiva da solo: verificare che l'attesa al primo accesso sia accettabile.

## 16. MVP ed evoluzioni

### MVP
| Funzione | Valore | Frequenza | Complessità | Costi ricorrenti | Dipende da |
|---|---|---|---|---|---|
| Archivio (modello essenziale, portata + tag, cuore, ricerca) | Alto | Quotidiana | Bassa | — | — |
| Schermata di revisione / modulo manuale | Alto | Settimanale | Media | — | Archivio |
| Inserimento da testo con IA | Alto | Settimanale → meno | Media | Bassi | IA, revisione |
| Import da link | Alto | Settimanale | Media | Molto bassi | Revisione |
| Famiglie, varianti, proprietà + elenco iniziale | Alto | Invisibile | **Alta** | — | — |
| Ricerca per ingredienti con base fissa e filtri | **Molto alto** | Quotidiana | Media | — | Ingredienti |
| Restrizioni: glutine, lattosio, vegetariano, vegano | Alto | Occasionale | Media | — | Proprietà |
| Autocompletamento con ingredienti frequenti | Medio | Quotidiana | Bassa | — | Ingredienti |
| Ricalcolo porzioni | Alto | Frequente | Media | — | Quantità strutturate |
| Generazione IA + cronologia 7 giorni | Alto | Settimanale | Media | Bassi | IA |
| Varianti IA | Alto | Occasionale | Bassa | Bassi | Generazione |
| Modalità cucina | Alto | Ogni cottura | Bassa-media | — | Archivio |
| Export (completo + schema.org) e ripristino | Medio | Rara | Bassa-media | — | Archivio |
| Inviare una ricetta | Medio | Occasionale | Bassa | — | Archivio |
| Login monoutente, tetto di spesa IA | Necessario | — | Bassa | — | — |
| Autocompletamento dei tag, sinonimi degli ingredienti, "Altre idee" | Medio | Frequente | Bassa | Bassi | Archivio, ingredienti, generazione |

> **Punto critico.** La gestione degli ingredienti (famiglie, varianti, proprietà, elenco iniziale) è la parte più complessa e regge ricerca e restrizioni. Se il progetto andasse ridotto, è lì che conviene semplificare.

### Evoluzione
14 allergeni UE · quantità nei passaggi · consultazione offline · testo/voce libera per gli ingredienti · sostituzioni · mancanti → lista della spesa · "Sorprendimi" dall'archivio · difficoltà e attrezzatura.

Priorità decise dopo l'MVP [D101]: fase 8 lista della spesa, "Sorprendimi", sostituzioni; fase 9 "da foto o screenshot", difficoltà e attrezzatura; fase 10 consultazione offline. Quantità nei passaggi già fatta [D100]. Fatti anche: filtri di difficoltà e attrezzi nelle idee dell'IA; ingredienti a voce o a testo libero in "Cosa cucino?" [D102].

### Idee future
Stagionalità · più ricette "in corso" contemporaneamente.

### Proposte non ancora classificate
Import + variante in un passo (candidata all'Evoluzione). Inserimento "da foto o screenshot" letto dall'IA (didascalie social, fotogrammi dei reel, pagine di libri) [D96].

## 17. Criteri di accettazione

### CA-01 Ricerca "fattibili subito"
- **Dato** un archivio con "Frittata di zucchine" (uova, zucchine, olio, sale; prezzemolo facoltativo) e la base fissa con olio e sale,
- **quando** inserisco "uova" e "zucchine",
- **allora** la frittata compare in "Fattibili subito", anche senza prezzemolo, e la ricerca non effettua chiamate all'IA.

### CA-02 Ricerca "manca qualcosa"
- **Dato** "Carbonara di zucchine" con guanciale tra gli ingredienti essenziali,
- **quando** inserisco uova, zucchine e pecorino ma non il guanciale,
- **allora** la ricetta compare in "Manca qualcosa" con "manca: guanciale". Una ricetta con 3 mancanti non compare.

### CA-03 Famiglie e varianti
- **Dato** una ricetta con "pomodori pelati",
- **quando** dichiaro "pomodorini",
- **allora** la riga è coperta con l'avviso "variante diversa". Se dichiaro "pomodoro" (famiglia), è coperta senza avviso.

### CA-04 Stasera manca
- **Dato** "uova" nella base fissa,
- **quando** segno "stasera mancano le uova",
- **allora** le ricette con uova le considerano mancanti, la base fissa resta invariata e il giorno dopo le uova tornano disponibili.

### CA-05 Restrizione senza glutine
- **Dato** una ricetta con "spaghetti" (proprietà: glutine) e un'altra con "pasta di riso" (famiglia pasta, senza glutine),
- **quando** attivo "senza glutine",
- **allora** è mostrata solo la seconda, insieme all'avviso di sicurezza sulle allergie.

### CA-06 Ricalcolo porzioni
- **Dato** una ricetta per 2 con "160 g spaghetti" e "sale q.b.",
- **quando** scelgo 4 persone,
- **allora** vedo "320 g spaghetti" e "sale q.b." invariato.

### CA-07 Inserimento da testo
- **Dato** un testo di ricetta incollato,
- **quando** l'IA lo struttura,
- **allora** la revisione mostra titolo, portata, porzioni, tempi, ingredienti (quantità, variante, famiglia, facoltativo) e passaggi, tutti modificabili. Nulla viene salvato senza conferma.

### CA-08 Inserimento senza IA
- **Dato** l'IA non disponibile (o il tetto raggiunto),
- **quando** scelgo "compila a mano",
- **allora** posso creare e salvare una ricetta completa, che compare nella ricerca per ingredienti.

### CA-09 Import da link
- **Dato** l'URL di una pagina con dati schema.org/Recipe,
- **quando** lo incollo,
- **allora** la revisione si apre precompilata e il link d'origine viene salvato con la ricetta. I dati della pagina passano all'IA per strutturare righe e unità; se l'IA non è disponibile si ottiene comunque una revisione precompilata da correggere a mano [D94].

### CA-10 Generazione
- **Dato** ingredienti e filtri impostati,
- **quando** premo "Proponimi qualcosa di nuovo",
- **allora** ricevo 3–4 idee brevi coerenti con ingredienti, filtri, base fissa e stile di cucina. Scegliendone una ottengo una ricetta con dosi e tempi precisi, che resta in "Idee recenti" per 7 giorni se non la salvo.

### CA-11 Variante
- **Dato** una ricetta dell'archivio,
- **quando** chiedo "versione vegetariana" e salvo con "Salva come nuova",
- **allora** l'originale resta invariato e la nuova ricetta mantiene il riferimento all'originale.

### CA-12 Modalità cucina e continuità
- **Dato** una ricetta in modalità cucina sul telefono con 2 passaggi spuntati e 6 persone,
- **quando** apro l'app sul tablet lo stesso giorno,
- **allora** la ritrovo in "In corso oggi" con le stesse spunte e porzioni. Il giorno dopo lo stato è azzerato.

### CA-13 Schermo sempre acceso
- **Dato** la modalità cucina aperta su un browser compatibile,
- **quando** non tocco lo schermo oltre il tempo di spegnimento del dispositivo,
- **allora** lo schermo resta acceso.

### CA-14 Tetto di spesa IA
- **Dato** un tetto mensile impostato,
- **quando** la spesa raggiunge l'80%, compare un avviso; **quando** raggiunge il 100%, le funzioni IA si disattivano fino al mese successivo,
- **allora** in entrambi i casi archivio, ricerca, modalità cucina e inserimento manuale continuano a funzionare.

### CA-15 Export e ripristino
- **Dato** un archivio con ricette, ingredienti personalizzati e impostazioni,
- **quando** esporto il file completo e lo ripristino in un'installazione vuota,
- **allora** ottengo lo stesso archivio, senza perdite.

### CA-16 Accesso monoutente
- **Dato** un account autorizzato configurato,
- **quando** un altro account tenta l'accesso,
- **allora** l'accesso è rifiutato.

### CA-17 Facoltativo con restrizione
- **Dato** una zuppa senza glutine tra gli ingredienti essenziali, con "crostini di pane" facoltativi,
- **quando** attivo "senza glutine",
- **allora** la zuppa compare con l'indicazione "senza glutine se ometti: crostini", insieme all'avviso di sicurezza, e in modalità cucina i crostini appaiono barrati.

### CA-18 Arrotondamenti
- **Dato** una ricetta per 4 con "3 uova", "1 cucchiaio di olio" e "250 g di farina",
- **quando** scelgo 6 persone,
- **allora** vedo "5 uova" (4,5 arrotondato), "1,5 cucchiai di olio" e "380 g di farina" (375 arrotondato), con il segno di "arrotondato" accanto a uova e farina.

### CA-19 Esclusione per famiglia
- **Dato** ricette con "aglio fresco" e altre con "aglio in polvere",
- **quando** escludo "aglio" (famiglia), spariscono entrambe; **quando** escludo "aglio in polvere", spariscono solo le seconde.

## 18. Decisioni progettuali e motivazioni

Elenco completo in `docs/esplorazione/DECISIONI.md`. Le decisioni più rilevanti:

| # | Decisione | Motivazione |
|---|---|---|
| D2, D43 | Momento principale "davanti al frigo"; home con pulsante "Cosa cucino?" in primo piano | È lo scenario più frequente; la home riepilogativa aggiunge "in corso" e "recenti" |
| D5 | Priorità alla pari: decidere e inventare | Le due esigenze per cui oggi si usano siti e IA |
| D8 | Base fissa + "stasera manca" invece di una dispensa completa | Buoni risultati con poca manutenzione; le dispense complete vengono abbandonate |
| D10 | Quantità ignorate nella ricerca | Semplifica uso e logica senza perdere utilità reale |
| D11, D34 | Famiglie + varianti, proprietà per variante | Corrispondenze sensate (pomodorini ≈ pelati) e filtri "senza X" affidabili (pasta di riso) |
| D13 | IA solo su richiesta, archivio prima | Costi controllati, risposte immediate, app usabile senza IA |
| D16 | Solo il cuore come memoria personale | Modello essenziale; scelta reversibile |
| D17 | "Aggiorna" o "Salva come nuova" al salvataggio | Varianti senza duplicati forzati e senza perdite |
| D18 | Porzioni di riferimento + ricalcolo | Copre il caso "spesso ospiti" senza campi in più |
| D20, D57 | Testo libero strutturato dall'IA → revisione | Rende rapido inserire ricette strutturate, condizione necessaria per la ricerca |
| D25 | 3–4 idee brevi, poi ricetta completa | Più scelta a costo minore |
| D26, D56 | Cronologia delle idee per 7 giorni | Risolve "l'IA non conserva nulla" senza sporcare l'archivio |
| D28, D29 | Modalità cucina a pagina unica, due colonne, spunte, schermo acceso | Visione d'insieme e praticità a mani sporche |
| D42 | Navigazione Cucino · Ricette · Aggiungi · Impostazioni | Poche sezioni chiare |
| D47 | Stile caldo da ricettario, confermato con i mockup | Atmosfera da libro di cucina, funziona senza foto |
| D49, D51 | Piattaforma gestita, budget 0–5 € | Nessun server da mantenere; costi minimi |
| D50 | Login con account esistente, un solo account | Nessuna password da gestire; app privata |
| D52 | Export completo + schema.org, ripristino nell'MVP | Indipendenza dai fornitori; un backup senza ripristino non serve |
| D54 | Fornitore IA intercambiabile | Evita il lock-in e permette di inseguire qualità e costo |
| D55 | Elenco iniziale ingredienti generato dall'IA e rivisto | Autocompletamento utile dal primo giorno a costo quasi nullo |

## 19. Questioni aperte

### Da risolvere nella progettazione tecnica
- ~~**Q-01** Scelta dello stack~~ → **chiusa**: TypeScript, Next.js, Better Auth, Drizzle, Tailwind su Vercel + Neon [D70–D73]; dettagli in `docs/progettazione/ARCHITETTURA.md`.
- ~~**Q-02** Scelta del fornitore e del modello IA~~ → **chiusa**: OpenAI `gpt-6.2-sol` come predefinito, cambiabile in ogni momento da configurazione [D88]; prove in `docs/verifiche/02-prova-ia.md` (manuale) e `03-prova-ia-api.md` (via API).
- ~~**Q-03** Importo del tetto di spesa IA~~ → **chiusa**: 3 €/mese [D59].
- ~~**Q-04** Limiti dei piani gratuiti~~ → **chiusa**: vedi `docs/verifiche/01-verifiche-preliminari.md`; ricontrollare all'attivazione.
- ~~**Q-05** Schermo sempre acceso sui dispositivi~~ → **chiusa**: supportato su Android, PC/Mac, iPad (iPadOS 18.4+ per l'app installata) [D61].
- ~~**Q-06** Formato del file di export~~ → **chiusa**: JSON versionato senza dati temporanei, ripristino a sostituzione completa in transazione (ARCHITETTURA §5) [D79].

### Regole funzionali → tutte chiuse (2026-11-23)
- ~~**Q-07**~~ Facoltativi con proprietà vietata → mostrati con "ometti X" [D62] (§11.4)
- ~~**Q-08**~~ Ordinamento → meno mancanti, preferiti, tempo [D63] (§11.3)
- ~~**Q-09**~~ Esclusioni → per famiglia o per variante, secondo cosa si scrive [D64] (§11.4)
- ~~**Q-10**~~ Arrotondamenti → "da cucina" [D65] (§11.5)
- ~~**Q-11**~~ Unità di misura → conversione in metrico in revisione [D67] (§12)
- ~~**Q-12**~~ Portate → sei di base + lievitati e pane [D66] (§8.1)
- ~~**Q-13**~~ Avviso allergie → solo con restrizione attiva [D68] (RNF-15)
- ~~**Q-14**~~ Proposte minori → confermati autocompletamento tag, "Altre idee", sinonimi [D69]; scartata la nota sulla riga ingrediente; import + variante in un passo resta candidata all'Evoluzione; formato e contenuto dell'export spostati in Q-06.

## 20. Fasi successive

1. ✅ **Verifiche preliminari** (completate il 2026-11-23): stima dei costi IA, confronto dei piani gratuiti, compatibilità dello schermo sempre acceso.
2. **Progettazione tecnica**: scelta dello stack (Q-01), modello dati, interfacce interne (IA, import, autenticazione), formato di export (Q-06).
3. **Elenco iniziale degli ingredienti**: generazione con l'IA e revisione.
4. **Mockup definitivi** delle schermate chiave nello stile scelto, soprattutto la **schermata di revisione**, che non è ancora stata disegnata.
5. **Sviluppo dell'MVP per incrementi**, in un ordine che rende l'app utile il prima possibile [PROPOSTA]:
   1. archivio + revisione/modulo manuale + login;
   2. ingredienti (famiglie, varianti, proprietà) + elenco iniziale;
   3. ricerca per ingredienti, base fissa, filtri, restrizioni;
   4. pagina ricetta, ricalcolo porzioni, modalità cucina, "in corso oggi";
   5. strutturazione da testo e import da link;
   6. generazione, cronologia, varianti, tetto di spesa;
   7. export, ripristino, invio ricetta.
6. **Uso reale per qualche settimana**, poi revisione delle priorità in Evoluzione.
