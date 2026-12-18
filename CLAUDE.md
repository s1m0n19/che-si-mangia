# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Progetto

"Che si mangia?" è un ricettario personale (PWA, un solo utente autorizzato): trova cosa cucinare con gli ingredienti disponibili, archivia ricette, le struttura e le genera con l'IA. Lingua dell'interfaccia, dei documenti e degli identificatori nel codice: **italiano** (es. `normalizzaNome`, `Navigazione`, `etichetta`).

Documenti di riferimento, da consultare prima di decidere qualcosa di funzionale o tecnico:
- `SPEC.md` — *cosa* fa l'app (criteri di accettazione CA-xx).
- `docs/progettazione/ARCHITETTURA.md` — *come* è costruita: stack, moduli, modello dati, flussi, piano a fasi.
- `docs/esplorazione/DECISIONI.md` — registro delle decisioni (D1–D99), citate come [Dn] negli altri documenti.
- `docs/progettazione/fase-*.md` — roadmap e checklist di ciascuna fase.

Lo sviluppo procede **per fasi** (ARCHITETTURA §10). Non anticipare funzionalità di fasi successive; le pagine non ancora sviluppate usano il componente `Segnaposto`.

## Comandi

```bash
npm run dev            # server di sviluppo (Turbopack)
npm run build          # build di produzione (genera anche i tipi di route come LayoutProps)
npm run lint           # ESLint
npx tsc --noEmit       # controllo tipi (richiede una build o `next dev` precedente per i tipi generati)
npm test               # Vitest, una volta
npm run test:watch     # Vitest in ascolto
npx vitest run src/domain/testo.test.ts   # un solo file di test
npx vitest run -t "uniforma"              # test per nome
npm run db:generate    # genera una migrazione SQL dallo schema in src/data/schema
npm run db:migrate     # applica le migrazioni al database di DATABASE_URL (.env.local → ramo dev)
npm run db:studio      # esplora il database
# Su Vercel gira `vercel-build` (= drizzle-kit migrate && next build): le migrazioni si applicano a ogni pubblicazione
npx tsx scripts/prova-ia/fumo.ts  # chiamata reale a entrambi i fornitori IA (costa qualche centesimo)
npx tsx scripts/prova-ia/esegui-prova.ts  # ripete la prova completa di fase 0b (~1,5 $; risultati in scripts/prova-ia/risultati/, escluso da git)
npm run icone          # rigenera le icone PWA provvisorie (scripts/genera-icone.mjs)
npx tsx --conditions=react-server scripts/esempi/carica-esempi.ts [--scrivi]  # 10 ricette di esempio dalla prova 0b, SOLO nel ramo dev (senza --scrivi è una prova)
```

I componenti shadcn/ui si aggiungono con `npx shadcn@latest add <nome>` (stile `base-nova`, basato su Base UI, non Radix).

## Next.js 16: leggere la documentazione locale

Questa versione di Next.js (16.4, con `cacheComponents` e `partialPrefetching` attivi) differisce da quella nota dai dati di addestramento. Prima di scrivere codice Next, leggere la guida pertinente in `node_modules/next/dist/docs/` (vedi `AGENTS.md`, che `next dev` rigenera da solo). Con Cache Components i dati dinamici vanno racchiusi in `<Suspense>`.

## Architettura

Moduli in `src/` (ARCHITETTURA §2), con dipendenze a senso unico:
- `domain/` — logica pura: corrispondenza ingredienti, restrizioni, porzioni, unità. **Nessun import da React, Next o database.** È l'unica parte coperta da test automatici (insieme a export/ripristino), ricavati dai criteri CA di `SPEC.md` (ARCHITETTURA §7).
- `data/` — schema Drizzle e accesso a Neon Postgres.
- `auth/` — Better Auth con Google; accetta solo l'indirizzo in `ALLOWED_EMAIL` (`user.validateUserInfo`, più un controllo in `databaseHooks.session.create.before`). `src/proxy.ts` (il "middleware" di Next 16, su Node) verifica la sessione sul database a ogni richiesta e rimanda a `/accesso`; nelle azioni server e nei route handler chiamare comunque `richiediSessione()`.
  Lo schema delle tabelle di Better Auth (`src/data/schema/auth.ts`) è scritto a mano a partire da `node_modules/@better-auth/core/dist/db/get-tables.mjs`: ricontrollarlo se si aggiorna Better Auth o si aggiunge un plugin con tabelle. (La CLI attuale si chiama `auth`, non `@better-auth/cli`, che è deprecata.)
- `ai/` — unico punto di contatto con i fornitori IA: `Fornitore` (interfaccia) con due implementazioni in `ai/fornitori/` (OpenAI Responses API + `zodTextFormat`; Anthropic Messages API + `zodOutputFormat`). `eseguiCompito` chiede la risposta nello schema Zod di `domain/ricetta.ts`, la controlla (schema, poi regole di `domain/regole.ts`), ritenta una volta comunicando i problemi e registra ogni chiamata in `ai_usage`. Modelli, prezzi e livello di ragionamento in `ai/config.ts`. Fornitore e modello si scelgono con `AI_FORNITORE` (predefinito `openai`) e `AI_MODELLO` (uno dei modelli in `PREZZI`) [D88]: non scrivere nomi di modelli altrove nel codice. Istruzioni di sistema in `ai/istruzioni.ts` (fisse per compito; i dati variabili vanno nel messaggio); anteprima rigenerabile con `npx tsx scripts/prova-ia/anteprima-istruzioni.ts`.
- `import/` (lettura pagine, schema.org/Recipe), `export/` (export e ripristino).
- `app/` — pagine Next (App Router); `components/` — componenti condivisi; `components/ui/` — generati da shadcn.

Export e ripristino (fase 7): formato del file, controlli dei collegamenti, schema.org e promemoria in `domain/esportazione.ts`; lettura completa in `export/leggi.ts` (server-only); scaricamento con i route handler `/api/export` e `/api/export/schema-org` (che segnano `settings.ultimo_export_il`); pagina `/impostazioni/export`. Ripristino: anteprima nel browser (`components/export/ripristino.tsx`, con `archivioAttualeAzione`), copia automatica dei dati attuali, poi POST a `/api/ripristino` (route handler: il file può superare 1 MB) che chiama `ripristinaArchivio` in `export/ripristina.ts`: un unico `db.batch` che svuota e reinserisce con gli id originali, ricalcola i contatori e riallinea le sequenze. Promemoria [RF-73]: `components/export/promemoria-server.tsx` nella home (copia più vecchia di 30 giorni, «Più tardi» in `localStorage` per 7 giorni) e data dell'ultima copia nella riga di Impostazioni. Invia ricetta [RF-74]: `components/ricette/invia-ricetta.tsx` (condivisione del dispositivo o appunti), testo in `domain/condivisione.ts`; le persone della pagina ricetta sono condivise con `PersoneRicetta` / `usePersone` di `corpo-ricetta.tsx`.

Idee dell'IA (fase 6): blocco "Idee nuove" in "Cosa cucino?" (`components/ricerca/idee-nuove.tsx`, richiesta libera e ultime idee nello stato della ricerca in `localStorage`), azione `proponiIdeeAzione` in `src/app/(app)/cosa-cucino/azioni.ts` (il browser manda id e filtri; nomi, contesto e titoli da evitare si ricavano sul server). Tabella `ai_idea` (una riga per richiesta: `parametri` con nomi, `idee`, `ricette` generate per posizione con `salvataCome`), dati in `data/idee.ts` (cancellazione dopo 7 giorni a ogni scrittura e lettura della cronologia), logica in `domain/idee.ts`. "Idee recenti" è `/idee`; ogni idea apre `/idee/[id]/[n]`, che genera la ricetta una sola volta (`generaRicettaAzione` in `src/app/(app)/idee/azioni.ts`, con classificazione) e la conserva in `ai_idea.ricette`. Da lì: `/idee/[id]/[n]/cucina` (modalità cucina con stato solo nel browser, `CucinaLocale`, D97) e `/idee/[id]/[n]/salva` (revisione precompilata; `modo.idea` fa uscire l'idea dalla cronologia dopo il salvataggio). `ModalitaCucina` riceve `salvataggio` (archivio o locale) e `uscita`; `CorpoRicetta` riceve `cucina` e un contenuto aggiuntivo. Varianti: "Chiedi una variante" sulla pagina ricetta (`components/varianti/chiedi-variante.tsx`, azione `creaVarianteAzione` in `src/app/(app)/ricette/[id]/azioni.ts`); la variante pronta passa in `sessionStorage` a `/ricette/[id]/variante`, che apre `Revisione` in modifica con `variante` (niente Elimina, uscita con conferma). Generazione e varianti restituiscono anche la classificazione (`RicettaStrutturata`, `Variante`). Stile di cucina e tetto: tabella `settings` (riga unica), `data/impostazioni.ts`, pagina `/impostazioni/stile-ia`.

Lista della spesa (fase 8): tabella `shopping_item` (una riga per variante e unità, quantità sommate, `provenienze` in jsonb, spunte), logica in `domain/spesa.ts` (proposte dalla ricetta con base fissa e facoltativi senza spunta, somma, kg/l, categorie, testo da inviare), dati in `data/spesa.ts`, azioni in `src/app/(app)/spesa/azioni.ts`, pagina `/spesa` (riga nella home). Si aggiunge dalla pagina ricetta (`components/spesa/aggiungi-spesa.tsx`, nel riquadro delle persone) e da "Manca qualcosa" (`InLista`, che usa il `variantId` dei mancanti della ricerca). Condivisione comune in `lib/condividi.ts`. Non è nell'export; il ripristino la svuota. "Sorprendimi" (fase 8): `domain/sorprendimi.ts` (fattibili non aperte negli ultimi 7 giorni, altrimenti con un solo mancante; giro senza ripetizioni), componente `components/ricerca/sorprendimi.tsx` in cima ai risultati; la copia della ricerca ha `apertaIl`. Sostituzioni (fase 8): compito IA `proponiSostituzioni` (schema `Sostituzioni` in `domain/ricetta.ts`, regole `problemiSostituzioni`), azione `proponiSostituzioniAzione` in `src/app/(app)/ricette/[id]/azioni.ts` (ricetta con le dosi per le persone scelte, base fissa e restrizioni), foglio `components/sostituzioni/non-ce-lho.tsx` accanto agli ingredienti di pagina ricetta e modalità cucina (solo archivio: prop `sostituzioni`). È un consiglio: la ricetta non cambia.

Ingredienti a parole [D102]: pulsante microfono in "Cosa cucino?" (`components/ricerca/testo-libero.tsx`): riconoscimento sul dispositivo in `domain/testo-libero.ts` (nomi e sinonimi, radici singolare/plurale, parole di contorno), ripiego su richiesta con il compito IA `riconosciIngredienti` (azione `riconosciIngredientiAzione`, solo nomi dell'elenco o null); riconoscimento vocale del browser dove disponibile.

Inserimento con l'IA (fase 5): "Incolla testo" e "Incolla link" (`/aggiungi/testo`, `/aggiungi/link`, nel gruppo `(schermo-intero)`, con `maxDuration = 300`) portano alla revisione precompilata, con l'avviso e il riepilogo degli ingredienti nuovi proposti dall'IA (`domain/proposte.ts`, D95). Il modulo `import/` contiene: `strutturazione.ts` (chiamata a `strutturaRicetta` con i nomi dell'elenco), `indirizzi.ts` (solo indirizzi pubblici, riconoscimento dei social), `scarica.ts` (scaricamento con controllo DNS, reindirizzamenti, 10 s, 3 MB), `pagina.ts` (JSON-LD `Recipe`, testo principale, metadati), `righe.ts` (conversione senza IA, D94), `leggi-link.ts`. Le funzioni di supporto non vanno esportate da file `"use server"` (diventerebbero azioni raggiungibili senza controllo): stanno in moduli `server-only`. Tetto di spesa [D93]: `domain/tetto.ts`, costanti `TETTO` in `ai/config.ts`, controllo prima di ogni chiamata in `ai/index.ts` (errore `tetto_raggiunto`), stato per le pagine con `statoTettoDelMese()`.

Pagine con dati: il contenuto che legge il database sta in un componente async dentro `<Suspense>` e comincia con `await connection()` e `richiediSessione()`. La navigazione legge `usePathname()`, quindi nel layout è racchiusa in `<Suspense>` (con `NavigazioneBase` come segnaposto): senza, le route con parametri non passano la build.

Ingredienti: tabelle `ingredient_family` (con categoria), `ingredient_variant` (proprietà nullabili = eredita dalla famiglia), `ingredient_synonym`; schema dell'elenco e regole in `domain/ingredienti.ts`. L'elenco iniziale è la migrazione di dati `0003_elenco_ingredienti.sql`, generata da `scripts/elenco-ingredienti/` a partire da `elenco-finale.json` [D89]: per modificarlo in seguito servono nuove migrazioni (o, dalla fase 2, l'interfaccia), non la riscrittura della 0003. La `0005_elenco_integrazioni.sql` ne è il primo esempio: inserimenti che saltano i nomi già presenti.
Dalla fase 2 l'elenco si corregge da Impostazioni → Ingredienti (`/impostazioni/ingredienti`): regole in `domain/gestione-ingredienti.ts` (nomi unici tra famiglie, varianti e sinonimi; variante generica legata alla famiglia; sposta, unisci, elimina solo se non usato), scritture in `data/gestione-ingredienti.ts`, azioni in `src/app/(app)/impostazioni/ingredienti/azioni.ts`. Una pagina può allargare il contenitore del layout `(app)` oltre `max-w-3xl` mettendo `data-largo` su un suo elemento.

Difficoltà e attrezzatura (fase 9): `recipe.difficolta` (`DIFFICOLTA`, null = non indicata) e `recipe.attrezzatura` (text[] di `ATTREZZI`, vincoli `check`), campi dello schema `Ricetta` inviato all'IA (criteri nelle istruzioni `FORMATO`), nella revisione e nella pagina ricetta (`components/ricette/dati-ricetta.tsx`). Ricette salvate prima (idee generate, varianti in sessione) passano da `completaRicetta`. L'export è alla versione 2; i file della versione 1 si convertono in `leggiFileExport`. Filtri: `passaDifficoltaAttrezzi` in `domain/filtri.ts` (difficoltà massima "facile"/"media", attrezzi esclusi), usata da `cerca` e da `filtraRicette`; controlli `ControlliDifficolta` e `ControlliAttrezzi` in `components/ricerca/controlli.tsx`. Ricette esistenti: compito IA `classificaRicette` (gruppi di `RICETTE_PER_GRUPPO`, regole `problemiClassificazioneRicette`), dati in `data/classificazione.ts`, azioni e pagina `/impostazioni/difficolta` con conferma (`components/impostazioni/difficolta-esistenti.tsx`); nulla si salva senza «Salva». Da foto o screenshot: `/aggiungi/foto` (`components/aggiungi/inserimento-foto.tsx`), immagini ridotte nel browser (`lib/immagini.ts`, limiti in `domain/foto.ts`), POST multipart a `/api/foto` → `import/foto.ts` → compito `strutturaDaFoto` (`RichiestaFornitore.immagini`, supportato da entrambi i fornitori); le immagini non si salvano.

Ricette: tabelle `recipe`, `recipe_ingredient` (ogni riga punta a una variante; vincolo "quantità + unità oppure quantità a testo"), `recipe_step`, `tag`, `recipe_tag`. Portata, unità e origine sono `text` con vincoli `check` costruiti dalle costanti di `domain/`: aggiungere un valore richiede una migrazione. La conversione `Ricetta` ↔ archivio (pulizia, risoluzione dei nomi in varianti con `indiceVarianti`) sta in `domain/archivio.ts`.

Scritture composte: il driver `neon-http` non supporta `db.transaction`; si usa un unico `db.batch([...])` (eseguito come transazione), prendendo prima con `nextval(pg_get_serial_sequence(...))` gli id che servono alle righe collegate (vedi `data/ricette.ts`). `contatore_uso` delle varianti = numero di ricette che le usano, ricalcolato nello stesso batch a ogni salvataggio ed eliminazione. Le azioni server dell'archivio sono in `src/app/(app)/ricette/azioni.ts`: ognuna chiama `richiediSessione()` e convalida con Zod i dati ricevuti. Per provare a mano le funzioni di `data/` con tsx serve `--conditions=react-server` (per `server-only`).

Gli schemi Zod in `domain/ricetta.ts` sono inviati ai fornitori come formato obbligatorio della risposta: usare `z.strictObject`, campi sempre presenti con `.nullable()` (mai `.optional()`), nessun vincolo di contenuto nello schema; le regole vanno in `domain/regole.ts`.

Pagine: quelle protette stanno nel gruppo `src/app/(app)/` (con la navigazione nel suo layout); le schermate a tutto schermo senza navigazione (revisione: `/aggiungi/manuale`, `/ricette/[id]/modifica`) nel gruppo `src/app/(schermo-intero)/` (anche la modalità cucina `/ricette/[id]/cucina`); `src/app/accesso/` è fuori dai gruppi. La revisione è il componente `components/revisione/Revisione` (modello del modulo e conversioni in `domain/revisione.ts`), da riusare precompilato nelle fasi 5 e 6. Nei componenti non usare le chiavi delle righe (`nuovaChiave`) come `id` HTML: differiscono tra server e browser, usare `useId`. Il database usa `casing: "snake_case"`: proprietà camelCase in TypeScript, colonne snake_case in SQL.

Ricerca per ingredienti e ricalcolo delle porzioni girano **nel browser** su una copia locale dei dati; il server legge e scrive e chiama l'IA (ARCHITETTURA §4). La ricerca è `domain/ricerca.ts` (§11, con D91: riga generica coperta da qualsiasi variante) e il ricalcolo `domain/porzioni.ts` (le quantità scritte nei passaggi: `domain/passaggi.ts`, D100); la copia dei dati la prepara `data/ricerca.ts` e la usa `components/ricerca/cosa-cucino.tsx` (`/cosa-cucino`), che ricorda la ricerca in `localStorage` per la giornata. Base fissa: tabella `pantry_staple` (solo varianti; la generica vale per la famiglia, D92), proposta iniziale nella migrazione 0006, pagina `/impostazioni/base-fissa`. Timer della modalità cucina: logica in `domain/timer.ts` (istante di fine, pausa con tempo rimasto, durate lette dal testo del passaggio solo come scelta rapida), interfaccia in `components/cucina/timer-cucina.tsx` (`useTimerCucina` con stato in `sessionStorage`, mai nel database; `FoglioTimer` dal passaggio corrente; `BarraTimer` in fondo allo schermo), segnale in `lib/avviso-sonoro.ts` (Web Audio sbloccato al tocco su «Avvia», vibrazione). Modalità cucina e "In corso oggi" (fase 4): tabella `cooking_state` (una riga per ricetta e giorno, giorno nel fuso `Europe/Rome`, spunte per posizione, azzerata quando la ricetta viene aggiornata), logica in `domain/cucina.ts`, dati in `data/cucina.ts`; la pagina ricetta (`components/ricette/corpo-ricetta.tsx`) e la cucina (`components/cucina/modalita-cucina.tsx`) leggono `?persone=` e `?senza=` dalla ricerca.

Server di sviluppo: se dopo una modifica a un componente client compaiono errori di idratazione o l'HTML del server non riflette il codice, la cache di `next dev` è rimasta indietro: fermarlo, `rm -rf .next/dev` e riavviarlo.

## Stile e interfaccia

- Palette "caldo da ricettario" (crema e terracotta) definita come variabili in `src/app/globals.css`, con tema scuro **automatico** via `prefers-color-scheme` (la variante `dark:` di Tailwind è legata alla media query, non a una classe). Usare i token (`bg-card`, `text-muted-foreground`, `text-primary`…), mai colori fissi.
- Caratteri: Fraunces per i titoli (`font-heading`, applicato di base a h1–h3), Source Sans 3 per il testo.
- Riferimento visivo: mockup approvato su claude.ai (variante "Caldo"): https://claude.ai/artifact/2gQt3xTAEEGKi2qbDF4X3D
- Navigazione a 4 sezioni (`/`, `/ricette`, `/aggiungi`, `/impostazioni`): barra in basso sotto `md`, colonna laterale da `md` in su. Aree di tocco di almeno 44px.

## PWA

`src/app/manifest.ts` e il service worker scritto a mano `public/sw.js`, registrato solo in produzione. Pagine sempre dalla rete; se la rete manca, il service worker serve l'app offline `/offline` (fase 10), file statici prima dalla cache, `/api/` mai dal service worker. Se si cambia la strategia, incrementare `VERSIONE` in `sw.js` (la cache `che-si-mangia-offline` resta).

Offline (fase 10): `Sincronizza` (nei layout `(app)` e `(schermo-intero)`) invia le spunte in coda e aggiorna in sottofondo la copia dei dati (`/api/offline` → `data/offline.ts`) nella Cache Storage, insieme alla pagina `/offline` e ai suoi file statici (`lib/offline.ts`). `/offline` è statica, esclusa dal proxy, e sceglie la vista dall'indirizzo (`vistaDa` in `domain/offline.ts`): home, archivio, ricetta, cucina, lista, "Cosa cucino?". Dentro `ModoOffline` i componenti nascondono ciò che chiede il server (`useModoOffline`). Spunte di cucina e lista senza rete (o se il server non risponde) vanno in coda (`aggiungiAllaCoda`), l'ultima per ricetta o voce vince. Per provare l'offline: `next build` + `next start`, cache preparata nel browser, poi server spento (vedi la verifica della fase 10).

## Ambienti

Variabili d'ambiente elencate in `.env.example`; in locale vanno in `.env.local`. Il database di sviluppo e delle anteprime è il ramo `dev` di Neon, mai quello di produzione. Repository GitHub privato e pubblicazione automatica su Vercel (ramo principale → produzione).

## Collaborazione con l'utente

- Le domande di progettazione si pongono con lo strumento di domande interattive, non come elenco nel testo.
- Le azioni esterne (creare il repository, fare push, configurare servizi) si fanno solo dopo conferma, mostrando prima cosa verrà caricato. Per gli account esterni (Neon, Google Cloud, Vercel) si guida l'utente passo passo.
