/**
 * Struttura della ricetta (SPEC §8, D82–D85).
 *
 * Gli schemi descrivono solo la FORMA dei dati e sono pensati per essere
 * inviati ai fornitori IA come formato obbligatorio della risposta: tutti i
 * campi sono sempre presenti (i valori assenti sono `null`), nessun vincolo
 * che i formati strutturati non supportano. Le regole di contenuto stanno in
 * `problemiRicetta()` (regole.ts), controllate dal server.
 */
import { z } from "zod";
import { CATEGORIE } from "./ingredienti";

export const PORTATE = [
  "antipasto",
  "primo",
  "secondo",
  "contorno",
  "piatto unico",
  "dolce",
  "lievitati e pane",
] as const;

/** Unità ricalcolabili [D82]: base metriche, cucchiai e pezzi (anche con nome). */
export const UNITA = [
  "g",
  "ml",
  "cucchiaio",
  "cucchiaino",
  "pezzo",
  "spicchio",
  "foglia",
  "fetta",
  "rametto",
  "pizzico",
] as const;

/** Difficoltà di una ricetta (fase 9, D101). */
export const DIFFICOLTA = ["facile", "media", "impegnativa"] as const;

/**
 * Attrezzi da indicare (fase 9): solo ciò che non tutti hanno o che a volte si vuole evitare.
 * Pentole, padelle, teglie e fruste non si elencano.
 */
export const ATTREZZI = [
  "forno",
  "microonde",
  "planetaria",
  "robot da cucina",
  "frullatore",
  "frullatore a immersione",
  "friggitrice ad aria",
  "pentola a pressione",
  "griglia",
  "gelatiera",
  "macchina per la pasta",
] as const;

/** Unità che si arrotondano all'intero, come i pezzi [D82, SPEC §11.5]. */
export const UNITA_A_PEZZI: readonly Unita[] = ["pezzo", "spicchio", "foglia", "fetta", "rametto", "pizzico"];

export const Portata = z.enum(PORTATE);
export const Unita = z.enum(UNITA);
export type Portata = z.infer<typeof Portata>;
export type Unita = z.infer<typeof Unita>;
export const Difficolta = z.enum(DIFFICOLTA);
export const Attrezzo = z.enum(ATTREZZI);
export type Difficolta = z.infer<typeof Difficolta>;
export type Attrezzo = z.infer<typeof Attrezzo>;

export const RigaIngrediente = z.strictObject({
  gruppo: z.string().nullable().describe('Gruppo facoltativo, es. "Per la frolla"; null se la ricetta non ha gruppi'),
  ingrediente: z.string().describe('Nome dell\'ingrediente, al singolare e senza preparazione, es. "cipolla"'),
  quantita: z.number().nullable().describe("Quantità numerica in unità metriche; null se la quantità è a testo"),
  unita: Unita.nullable().describe("Unità della quantità numerica; null se la quantità è a testo"),
  quantitaTesto: z.string().nullable().describe('Quantità non numerica, es. "q.b."; null se la quantità è numerica'),
  valoreOriginale: z.string().nullable().describe('Quantità e unità d\'origine se convertite, es. "1 cup"; altrimenti null'),
  nota: z.string().nullable().describe('Preparazione, es. "tritata finemente"; altrimenti null'),
  facoltativo: z.boolean(),
});
export type RigaIngrediente = z.infer<typeof RigaIngrediente>;

export const Ricetta = z.strictObject({
  titolo: z.string(),
  portata: Portata,
  tag: z.array(z.string()),
  porzioni: z.number().int().describe("Numero di persone per cui sono scritte le dosi"),
  tempoPreparazioneMin: z.number().int().nullable(),
  tempoCotturaMin: z.number().int().nullable(),
  difficolta: Difficolta.nullable().describe("Difficoltà per chi cucina in casa; null se non si può dire"),
  attrezzatura: z.array(Attrezzo).describe("Attrezzi dell'elenco che servono davvero; vuoto se bastano pentole e padelle"),
  ingredienti: z.array(RigaIngrediente),
  passaggi: z.array(z.string()).describe("Passaggi in ordine, uno per elemento, senza numerazione"),
  note: z.string().nullable().describe("Consigli, conservazione, varianti dichiarate; altrimenti null"),
});
export type Ricetta = z.infer<typeof Ricetta>;

/** Proprietà di un ingrediente nuovo proposte durante la strutturazione [SPEC §8.3]. */
export const ClassificazioneIngrediente = z.strictObject({
  ingrediente: z.string().describe("Lo stesso nome usato nella riga ingrediente"),
  famiglia: z.string().describe('Concetto generico, es. "pomodoro" per "pelati"'),
  categoria: z.enum(CATEGORIE).describe("Categoria della famiglia nell'elenco degli ingredienti"),
  glutine: z.boolean(),
  lattosio: z.boolean(),
  carnePesce: z.boolean(),
  origineAnimale: z.boolean(),
});
export type ClassificazioneIngrediente = z.infer<typeof ClassificazioneIngrediente>;

/** Risposta di `strutturaRicetta`. */
export const RicettaStrutturata = z.strictObject({
  ricetta: Ricetta,
  classificazione: z.array(ClassificazioneIngrediente),
});
export type RicettaStrutturata = z.infer<typeof RicettaStrutturata>;

/** Risposta di `proponiIdee`: 3–4 proposte brevi. */
export const Idea = z.strictObject({
  titolo: z.string(),
  descrizione: z.string().describe("Una frase breve, al massimo 12 parole"),
  portata: Portata,
  tempoTotaleMin: z.number().int(),
});
export const Idee = z.strictObject({ idee: z.array(Idea) });
export type Idea = z.infer<typeof Idea>;
export type Idee = z.infer<typeof Idee>;

/** Risposta di `creaVariante`: la ricetta modificata, la classificazione dei suoi ingredienti e cosa è cambiato. */
export const Variante = z.strictObject({
  ricetta: Ricetta,
  classificazione: z.array(ClassificazioneIngrediente),
  modifiche: z.string().describe("Sintesi delle modifiche rispetto alla ricetta di partenza"),
});
export type Variante = z.infer<typeof Variante>;

/** Risposta di `proponiSostituzioni` (fase 8): 2–3 alternative a un ingrediente che manca. */
export const Sostituzione = z.strictObject({
  ingrediente: z.string().describe('Cosa usare al posto dell\'ingrediente che manca, es. "pancetta"'),
  dose: z.string().describe('Dose per le persone indicate, es. "150 g", "2 cucchiai", "+200 g" se si aumenta un ingrediente già presente'),
  nota: z.string().describe("Cosa cambia nel piatto e come usarla: una o due frasi brevi"),
});
export const Sostituzioni = z.strictObject({ alternative: z.array(Sostituzione) });
export type Sostituzione = z.infer<typeof Sostituzione>;
export type Sostituzioni = z.infer<typeof Sostituzioni>;

/**
 * Ricetta letta da dati salvati prima della fase 9 (idee generate, varianti in sessione):
 * difficoltà e attrezzatura possono mancare.
 */
export function completaRicetta(r: Omit<Ricetta, "difficolta" | "attrezzatura"> & Partial<Pick<Ricetta, "difficolta" | "attrezzatura">>): Ricetta {
  return { ...r, difficolta: r.difficolta ?? null, attrezzatura: r.attrezzatura ?? [] };
}

/** Ricette per ogni chiamata di `classificaRicette`: risposte brevi e veloci. */
export const RICETTE_PER_GRUPPO = 12;

/** Risposta di `classificaRicette` (fase 9): difficoltà e attrezzi per ricette già in archivio. */
export const ClassificazioneRicette = z.strictObject({
  ricette: z.array(
    z.strictObject({
      id: z.number().int().describe("Lo stesso id ricevuto"),
      difficolta: Difficolta.nullable(),
      attrezzatura: z.array(Attrezzo),
    }),
  ),
});
export type ClassificazioneRicette = z.infer<typeof ClassificazioneRicette>;

/** Risposta di `riconosciIngredienti` (ingredienti a parole): per ogni pezzo di testo, il nome dell'elenco o null. */
export const IngredientiRiconosciuti = z.strictObject({
  voci: z.array(
    z.strictObject({
      testo: z.string().describe("Il pezzo di testo ricevuto, uguale"),
      ingrediente: z.string().nullable().describe("Il nome dell'elenco che corrisponde, scritto esattamente come nell'elenco; null se nessuno"),
    }),
  ),
});
export type IngredientiRiconosciuti = z.infer<typeof IngredientiRiconosciuti>;
