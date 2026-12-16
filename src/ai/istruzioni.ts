/**
 * Istruzioni di sistema e messaggi per i compiti IA (SPEC §13, kit-prova-ia §2).
 *
 * Le istruzioni sono FISSE per compito (adatte alla cache dei fornitori);
 * tutto ciò che cambia da una richiesta all'altra va nel messaggio.
 * Al fornitore non arrivano dati personali né preferiti [SPEC §13.3, RNF-16].
 */
import { ATTREZZI, type Portata, type Ricetta } from "@/domain/ricetta";

export const RESTRIZIONI = ["senza glutine", "senza lattosio", "vegetariano", "vegano"] as const;
export type Restrizione = (typeof RESTRIZIONI)[number];

/** Contesto di cucina che accompagna ogni richiesta di generazione [D35]. */
export interface Contesto {
  baseFissa: string[];
  stile: string;
}

export interface Filtri {
  ingredienti: string[];
  persone: number;
  restrizioni: Restrizione[];
  esclusioni: string[];
  tempoMaxMin: number | null;
  portata: Portata | null;
  richiestaLibera: string | null;
  /** Fase 9: difficoltà massima e attrezzi da evitare (assenti nelle richieste salvate prima). */
  difficoltaMax?: "facile" | "media" | null;
  senzaAttrezzi?: string[];
}

export interface Prompt {
  istruzioni: string;
  messaggio: string;
}

// ---------------------------------------------------------------------------
// Parti comuni

export const RUOLO = `Lavori per "Che si mangia?", il ricettario personale di una famiglia italiana. Le ricette vengono seguite alla lettera in cucina, spesso per ospiti: precisione e chiarezza contano più di ogni altra cosa.`;

/** Come valutare difficoltà e attrezzatura (fase 9): nel formato di ogni ricetta e nella classificazione delle esistenti. */
const CRITERI_DIFFICOLTA = `- Difficoltà (tua valutazione, anche se il testo non la dice): "facile" = tecniche di base e nessun tempismo critico; "media" = qualche tecnica da curare (impasti, fritture, cotture da sorvegliare, più preparazioni da coordinare); "impegnativa" = tecniche delicate o lunghe (lievitati elaborati, sfoglie, creme da temperare, molte componenti). null solo se la ricetta è troppo incompleta per giudicare.
- Attrezzatura: solo gli attrezzi dell'elenco ammesso che servono davvero (il forno se qualcosa va in forno; planetaria, robot o frullatore solo se il testo li chiede o la preparazione non si fa ragionevolmente a mano). Vuoto se bastano pentole, padelle, teglie e fruste.`;

const FORMATO = `Forma dei dati
- Ingredienti: nome al singolare e senza indicazioni di preparazione ("cipolla", non "cipolle tritate"); la preparazione va nella nota della riga ("tritata finemente", "a temperatura ambiente"). I formati di pasta e i nomi che in cucina si usano solo al plurale restano come d'uso ("spaghetti", "ditalini", "pinoli").
- Quantità: numero con unità tra g, ml, cucchiaio, cucchiaino, pezzo, spicchio, foglia, fetta, rametto, pizzico. Liquidi in ml, solidi in g; uova, ortaggi interi e simili in pezzi. Se non c'è una dose numerica sensata, usa la quantità a testo ("q.b.", "a piacere", "1 mestolo") e lascia numero e unità a null: mai entrambe le forme nella stessa riga.
- Gruppi: solo nelle ricette composte (es. "Per la frolla", "Per il ripieno"); in quel caso ogni riga ha il suo gruppo, altrimenti tutti a null.
- Facoltativo: vero solo per gli ingredienti che si possono omettere senza cambiare il piatto.
- Passaggi: uno per elemento, senza numerazione, alla seconda persona ("Porta a bollore l'acqua"). Temperature in °C; per i forni indica statico o ventilato.
- Note: consigli, conservazione, varianti dichiarate; null se non c'è niente di utile da dire.
- Tempi in minuti: preparazione = lavoro attivo; cottura = tempo sul fuoco o in forno. Riposi e lievitazioni lunghe vanno nei passaggi e nelle note.
${CRITERI_DIFFICOLTA}`;

const PRECISIONE = `Precisione
- Dosi esatte in grammi, millilitri o pezzi; "q.b." solo per sale, pepe e ingredienti simili.
- L'acqua per lessare (pasta, riso, verdure) e il suo sale non vanno tra gli ingredienti: indicali nei passaggi ("in abbondante acqua salata"). Il sale e il pepe per condire restano tra gli ingredienti, a "q.b.".
- Nei passaggi non ripetere le dosi degli ingredienti ("unisci il burro", non "unisci 30 g di burro"): le dosi stanno nella lista e si ricalcolano quando cambiano le persone. Se un ingrediente si usa in più momenti, dividilo a parole ("metà del burro", "il brodo rimasto").
- Tempi e temperature per ogni cottura, con i segnali per capire quando è pronto (colore, consistenza, temperatura al cuore per le carni).
- Per i piatti della tradizione rispetta la ricetta classica; se te ne discosti, dichiaralo nelle note.
- Dosi coerenti con il numero di persone, ingredienti e passaggi coerenti tra loro: ogni ingrediente elencato è usato nei passaggi e viceversa.`;

export const CLASSIFICAZIONE = `Classificazione degli ingredienti
Per ogni ingrediente indica la famiglia (il concetto generico: "pomodoro" per "pelati", "pasta" per "ditalini", "formaggio" per "parmigiano") e quattro proprietà:
- glutine: frumento, farro, orzo, segale e derivati (pasta, pane, pangrattato, farine, couscous, birra…).
- lattosio: latte, panna, burro, yogurt e formaggi freschi o poco stagionati. I formaggi naturalmente privi di lattosio (parmigiano, grana, pecorino e altri stagionati a lungo) sono senza lattosio. I salumi sono senza lattosio, tranne prosciutto cotto e affettati di pollo e di tacchino; il pangrattato è senza lattosio.
- carnePesce: carne, pesce, molluschi, crostacei e loro derivati (brodo di carne, strutto, acciughe, gelatina animale). I formaggi non sono carne/pesce, anche se fatti con caglio animale.
- origineAnimale: tutto ciò che ha carnePesce, più latte e derivati, uova, miele.
Se il testo non permette di capire la versione (es. "brodo", "dado", "pangrattato"), assumi il caso più restrittivo: proprietà presente.`;

function righe(etichetta: string, valori: string[], seVuoto: string) {
  return `${etichetta}: ${valori.length ? valori.join(", ") : seVuoto}`;
}

function testoContesto(c: Contesto) {
  return [righe("In casa ho sempre", c.baseFissa, "nessun ingrediente"), `Il mio stile di cucina: ${c.stile || "non indicato"}`].join("\n");
}

function testoFiltri(f: Filtri) {
  return [
    righe("Ingredienti che ho", f.ingredienti, "nessuno in particolare"),
    `Persone: ${f.persone}`,
    righe("Restrizioni (da rispettare in modo assoluto)", f.restrizioni, "nessuna"),
    righe("Ingredienti da escludere", f.esclusioni, "nessuno"),
    `Tempo massimo (preparazione + cottura): ${f.tempoMaxMin ? `${f.tempoMaxMin} minuti` : "nessun limite"}`,
    `Portata: ${f.portata ?? "qualsiasi"}`,
    `Difficoltà: ${f.difficoltaMax === "facile" ? "solo ricette facili" : f.difficoltaMax === "media" ? "facile o media, non impegnativa" : "qualsiasi"}`,
    righe("Attrezzi che non voglio usare (da rispettare in modo assoluto)", f.senzaAttrezzi ?? [], "nessuno"),
    f.richiestaLibera ? `Richiesta: ${f.richiestaLibera}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

const REGOLE_VINCOLI = `Vincoli
- Le restrizioni sono assolute: con "senza glutine" usa solo ingredienti senza glutine e indicalo nel nome quando esiste la versione apposita ("pasta senza glutine"); "vegetariano" esclude carne e pesce; "vegano" esclude ogni ingrediente di origine animale.
- Gli ingredienti da escludere non devono comparire, neanche come facoltativi.
- Il tempo massimo vale per preparazione più cottura.
- Usa soprattutto gli ingredienti disponibili e quelli che ho sempre in casa; puoi aggiungere pochi altri ingredienti comuni se migliorano davvero il piatto.`;

// ---------------------------------------------------------------------------
// Compiti

export function promptStrutturaRicetta(testo: string, nomiInArchivio: string[] = []): Prompt {
  const istruzioni = `${RUOLO}

Il tuo compito: trasformare il testo di una ricetta (scritta a mano, copiata da una pagina web o da un libro) in dati strutturati, pronti per la revisione.

Fedeltà al testo
- Riporta la ricetta così com'è: non inventare dosi, ingredienti, tempi o passaggi che il testo non contiene. Se una dose manca, usa la quantità a testo con quello che dice il testo ("a piacere", "q.b.").
- Rendi leggibili abbreviazioni e refusi, e riscrivi i passaggi in frasi chiare senza aggiungere tecniche nuove.
- Unità non metriche (cup, oz, lb, tbsp, °F…): converti in metrico e riporta l'originale nel valore originale della riga (es. "1 cup"); nei passaggi scrivi le temperature in °C.
- Porzioni: quelle del testo; se mancano, stimale dalle dosi e scrivi nelle note che sono stimate. Tempi: solo se indicati o chiaramente deducibili dal testo, altrimenti null.
- Portata e titolo: dal testo; se il titolo manca, usane uno breve e descrittivo. Tag: solo se utili (es. "estivo", "per ospiti"), altrimenti nessuno.
- Rispondi in italiano anche se il testo è in un'altra lingua.

${FORMATO}

${CLASSIFICAZIONE}
${CATEGORIA}`;

  return { istruzioni, messaggio: `Testo della ricetta:\n"""\n${testo.trim()}\n"""${testoArchivio(nomiInArchivio)}` };
}

/** Strutturazione da foto o screenshot (fase 9): stesse regole del testo, la fonte sono le immagini allegate. */
export function promptStrutturaDaFoto(nota: string, numeroImmagini: number, nomiInArchivio: string[] = []): Prompt {
  const istruzioni = `${RUOLO}

Il tuo compito: leggere una ricetta da una o più immagini della stessa ricetta (pagine di un libro, una scheda scritta a mano, screenshot di un post o di un video) e trasformarla in dati strutturati, pronti per la revisione.

Lettura delle immagini
- Le immagini vanno lette insieme, nell'ordine dato: una ricetta può continuare da un'immagine all'altra (ingredienti in una, passaggi in un'altra).
- Se in un'immagine ci sono più ricette, prendi quella indicata nella nota; senza nota, quella principale o più completa.
- Ignora interfacce, pubblicità, commenti e testo che non fa parte della ricetta. Se una parte è illeggibile, non indovinarla: lasciala fuori e dillo nelle note.

Fedeltà al testo
- Riporta la ricetta così com'è: non inventare dosi, ingredienti, tempi o passaggi che le immagini non contengono. Se una dose manca, usa la quantità a testo con quello che dice il testo ("a piacere", "q.b.").
- Rendi leggibili abbreviazioni e refusi, e riscrivi i passaggi in frasi chiare senza aggiungere tecniche nuove.
- Unità non metriche (cup, oz, lb, tbsp, °F…): converti in metrico e riporta l'originale nel valore originale della riga (es. "1 cup"); nei passaggi scrivi le temperature in °C.
- Porzioni: quelle del testo; se mancano, stimale dalle dosi e scrivi nelle note che sono stimate. Tempi: solo se indicati o chiaramente deducibili, altrimenti null.
- Portata e titolo: dal testo; se il titolo manca, usane uno breve e descrittivo. Tag: solo se utili, altrimenti nessuno.
- Rispondi in italiano anche se le immagini sono in un'altra lingua.

${FORMATO}

${CLASSIFICAZIONE}
${CATEGORIA}`;

  const testoNota = nota.trim() ? `\nNota: ${nota.trim()}` : "";
  return { istruzioni, messaggio: `Immagini allegate: ${numeroImmagini}.${testoNota}${testoArchivio(nomiInArchivio)}` };
}

export function promptProponiIdee(contesto: Contesto, filtri: Filtri, ideeDaEvitare: string[] = []): Prompt {
  const istruzioni = `${RUOLO}

Il tuo compito: proporre 3 o 4 idee di piatti da cucinare con quello che c'è in casa, rispettando i vincoli. Ogni idea ha un titolo, una descrizione breve, la portata e il tempo totale realistico in minuti.

Come scegliere
- Idee distinte tra loro per tecnica o carattere, non variazioni dello stesso piatto.
- Piatti veri e riusciti: classici della cucina di casa accanto a proposte meno scontate, purché sensate.
- Il tempo totale indicato deve essere quello che serve davvero.
- Descrizione: una sola frase di al massimo 12 parole che dica cosa rende il piatto interessante (la tecnica, il carattere), senza elencare gli ingredienti già nel titolo. Esempio: "Ricotta stemperata con l'acqua di cottura: cremosa senza panna."

${REGOLE_VINCOLI}`;

  const evitare = ideeDaEvitare.length ? `\n\nNon riproporre queste idee già viste: ${ideeDaEvitare.join("; ")}` : "";
  return { istruzioni, messaggio: `${testoContesto(contesto)}\n\n${testoFiltri(filtri)}${evitare}` };
}

export function promptProponiSostituzioni(contesto: Contesto, ricetta: Ricetta, mancante: string, restrizioni: Restrizione[]): Prompt {
  const istruzioni = `${RUOLO}

Il tuo compito: sto cucinando questa ricetta e mi manca un ingrediente. Proponi 2 o 3 alternative per sostituirlo, dalla più fedele al piatto alla più lontana.

Come scegliere
- Alternative che funzionano davvero in questa ricetta, con la dose per le persone indicate.
- Preferisci gli ingredienti che ho sempre in casa, quando vanno bene; vale anche aumentare un ingrediente già presente nella ricetta (dose "+200 g") o ometterlo, se il piatto regge (dose "—").
- Nella nota spiega in una o due frasi brevi cosa cambia nel sapore o nella consistenza e come usarla (tempi, quando aggiungerla).
- Rispetta in modo assoluto le restrizioni indicate.
- Nomi degli ingredienti in minuscolo e al singolare, come in un ricettario ("pecorino", "pangrattato").`;

  return {
    istruzioni,
    messaggio: `${testoContesto(contesto)}\n${righe("Restrizioni (da rispettare in modo assoluto)", restrizioni, "nessuna")}\n\nRicetta (JSON, dosi già per le persone indicate):\n${JSON.stringify(ricetta, null, 2)}\n\nMi manca: ${mancante}`,
  };
}

/** Una ricetta in forma compatta per la classificazione: bastano ingredienti e passaggi. */
export interface RicettaDaClassificare {
  id: number;
  titolo: string;
  ingredienti: string[];
  passaggi: string[];
}

export function promptClassificaRicette(ricette: RicettaDaClassificare[]): Prompt {
  const istruzioni = `${RUOLO}

Il tuo compito: per ogni ricetta indica la difficoltà e gli attrezzi che servono. Rispondi per tutte le ricette ricevute, una volta ciascuna, con lo stesso id.

${CRITERI_DIFFICOLTA}

Attrezzi ammessi: ${ATTREZZI.join(", ")}.`;

  const testo = ricette
    .map((r) => [`[${r.id}] ${r.titolo}`, `Ingredienti: ${r.ingredienti.join("; ")}`, ...r.passaggi.map((p, i) => `${i + 1}. ${p}`)].join("\n"))
    .join("\n\n");
  return { istruzioni, messaggio: `Ricette:\n\n${testo}` };
}

export function promptRiconosciIngredienti(testi: string[], nomi: string[]): Prompt {
  const istruzioni = `${RUOLO}

Il tuo compito: qualcuno ha scritto o dettato cosa ha in casa. Per ogni pezzo di testo indica l'ingrediente dell'elenco che corrisponde, scritto esattamente come nell'elenco.
- Scegli il nome più specifico che corrisponde davvero ("stracchino" → "stracchino" se c'è, altrimenti il formaggio più vicino solo se è chiaramente la stessa cosa).
- Ignora quantità, stato e aggettivi ("avanzato", "mezzo", "fresco").
- Se il pezzo non è un ingrediente o non corrisponde a niente nell'elenco, usa null: meglio null che un abbinamento sbagliato.`;
  return { istruzioni, messaggio: `Pezzi di testo:\n${testi.map((t) => `- ${t}`).join("\n")}\n\nElenco degli ingredienti:\n${nomi.join(", ")}` };
}

/** Elenco dei nomi già in archivio, perché l'IA li riusi tali e quali (va nel messaggio, non nelle istruzioni). */
function testoArchivio(nomiInArchivio: string[]) {
  return nomiInArchivio.length
    ? `\n\nIngredienti già in archivio: se uno degli ingredienti corrisponde a uno di questi, usa esattamente lo stesso nome.\n${nomiInArchivio.join(", ")}`
    : "";
}

const CATEGORIA = `Indica anche la categoria della famiglia, una tra quelle ammesse dal formato (es. "Formaggi" per il pecorino, "Carne e salumi" per la 'nduja).`;

export function promptGeneraRicetta(contesto: Contesto, filtri: Filtri, idea: string, nomiInArchivio: string[] = []): Prompt {
  const istruzioni = `${RUOLO}

Il tuo compito: scrivere la ricetta completa di un piatto, precisa al punto da poterla seguire alla lettera, per il numero di persone indicato e nel rispetto dei vincoli.

${PRECISIONE}

${REGOLE_VINCOLI}

${FORMATO}

${CLASSIFICAZIONE}
${CATEGORIA}`;

  return {
    istruzioni,
    messaggio: `${testoContesto(contesto)}\n\n${testoFiltri(filtri)}\n\nPiatto da preparare: ${idea}${testoArchivio(nomiInArchivio)}`,
  };
}

export function promptCreaVariante(contesto: Contesto, ricetta: Ricetta, richiesta: string, nomiInArchivio: string[] = []): Prompt {
  const istruzioni = `${RUOLO}

Il tuo compito: creare una variante di una ricetta esistente secondo la richiesta, restando il più possibile fedele allo spirito dell'originale.

Come procedere
- Cambia solo ciò che la richiesta rende necessario e mantieni il resto (tecnica, struttura, tono dei passaggi).
- Ogni sostituzione deve funzionare in cucina: adegua dosi, tempi e passaggi di conseguenza. Se cambiano le persone, ricalcola le dosi con buon senso (uova e pezzi interi, tempi di cottura di teglie più grandi).
- Se la richiesta implica una restrizione ("vegetariana", "senza glutine"), rispettala in modo assoluto.
- "Con quello che ho" significa: adatta la ricetta agli ingredienti che ho sempre in casa, sostituendo quelli che mancano.
- Nella sintesi delle modifiche spiega in poche righe cosa hai cambiato e perché.

${PRECISIONE}

${FORMATO}

${CLASSIFICAZIONE}
${CATEGORIA}`;

  return {
    istruzioni,
    messaggio: `${testoContesto(contesto)}\n\nRicetta di partenza (JSON):\n${JSON.stringify(ricetta, null, 2)}\n\nRichiesta: ${richiesta}${testoArchivio(nomiInArchivio)}`,
  };
}
