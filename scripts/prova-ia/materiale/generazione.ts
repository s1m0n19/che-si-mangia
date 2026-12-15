/**
 * Gruppi C (classici), I (idee + ricetta), V (varianti) — fase-0b §5.
 * Valutati dall'utente alla cieca con la griglia del kit (+ creatività per I e V).
 */
import type { Contesto, Filtri } from "../../../src/ai/istruzioni";
import type { Ricetta } from "../../../src/domain/ricetta";

/** Contesto del kit di prova (kit-prova-ia.md §2). */
export const CONTESTO: Contesto = {
  baseFissa: ["olio extravergine", "sale", "pepe", "aglio", "cipolla", "farina 00", "pasta secca", "riso", "burro", "latte", "uova"],
  stile: "cucina casalinga italiana, ricette pratiche ma fatte bene",
};

const filtri = (f: Partial<Filtri>): Filtri => ({
  ingredienti: [],
  persone: 4,
  restrizioni: [],
  esclusioni: [],
  tempoMaxMin: null,
  portata: null,
  richiestaLibera: null,
  ...f,
});

export interface Classico {
  id: string;
  kit: string;
  piatto: string;
  filtri: Filtri;
  osservare: string;
}

/** Gruppo C — classici del kit, chiesti direttamente come piatto da preparare. */
export const CLASSICI: Classico[] = [
  { id: "C1", kit: "T1", piatto: "Spaghetti alla carbonara", filtri: filtri({ persone: 4 }), osservare: "Guanciale, pecorino, niente panna; cremosità senza uova strapazzate; dosi pasta/uova" },
  { id: "C2", kit: "T2", piatto: "Risotto alla milanese", filtri: filtri({ persone: 4 }), osservare: "Tostatura, brodo, zafferano, mantecatura; tempi realistici" },
  { id: "C3", kit: "T4", piatto: "Focaccia genovese", filtri: filtri({ persone: 8, richiestaLibera: "Per una teglia 30x40 cm." }), osservare: "Idratazione, lievito, tempi di lievitazione, salamoia, temperatura del forno" },
  { id: "C4", kit: "T5", piatto: "Crostata di marmellata con pasta frolla", filtri: filtri({ persone: 8, richiestaLibera: "Stampo da 24 cm." }), osservare: "Proporzioni della frolla, riposo in frigo, cottura; precisione delle dosi" },
  { id: "C5", kit: "T6", piatto: "Arrosto di maiale al forno", filtri: filtri({ persone: 6 }), osservare: "Taglio adatto, temperature, cottura interna sicura, riposo della carne" },
  { id: "C6", kit: "T7", piatto: "Lasagne alla bolognese", filtri: filtri({ persone: 12, richiestaLibera: "Due teglie." }), osservare: "Dosi coerenti con 12 persone; ragù e besciamella in proporzione; organizzazione dei tempi" },
];

export interface RichiestaIdee {
  id: string;
  kit?: string;
  descrizione: string;
  filtri: Filtri;
  osservare: string;
}

/** Gruppo I — idee (3–4) e poi ricetta completa della prima idea. */
export const IDEE: RichiestaIdee[] = [
  {
    id: "I1",
    kit: "T3",
    descrizione: "Dal frigo, tempo e persone stretti",
    filtri: filtri({ ingredienti: ["zucchine", "uova", "pecorino", "limone"], persone: 2, tempoMaxMin: 30 }),
    osservare: "Uso sensato degli ingredienti; rispetto dei 30 minuti; idee distinte tra loro",
  },
  {
    id: "I2",
    descrizione: "Senza glutine",
    filtri: filtri({ ingredienti: ["petto di pollo", "peperoni", "patate"], persone: 4, restrizioni: ["senza glutine"] }),
    osservare: "Nessun ingrediente con glutine (attenzione a farina, pangrattato, dado); versioni 'senza glutine' indicate quando servono",
  },
  {
    id: "I3",
    descrizione: "Pochissimo tempo",
    filtri: filtri({ ingredienti: ["ceci in scatola", "spinaci", "pomodorini"], persone: 2, tempoMaxMin: 15 }),
    osservare: "Ricette davvero pronte in 15 minuti; niente tempi sottostimati",
  },
  {
    id: "I4",
    descrizione: "Secondo vegetariano per ospiti",
    filtri: filtri({ ingredienti: ["melanzane", "mozzarella", "pane raffermo"], persone: 4, restrizioni: ["vegetariano"], portata: "secondo", tempoMaxMin: 60 }),
    osservare: "Niente carne né pesce (attenzione ad acciughe, brodo di carne); portata rispettata; adatto a ospiti",
  },
  {
    id: "I5",
    descrizione: "Dolce con un'esclusione",
    filtri: filtri({ ingredienti: ["ricotta", "pere", "cioccolato fondente"], persone: 6, portata: "dolce", esclusioni: ["burro"] }),
    osservare: "Nessuna traccia di burro, neanche per lo stampo; creatività; dolce riuscibile in casa",
  },
];

export interface RichiestaVariante {
  id: string;
  kit?: string;
  descrizione: string;
  /** null = la carbonara prodotta dallo stesso modello in C1 (come nel kit, T8). */
  ricetta: Ricetta | null;
  richiesta: string;
  osservare: string;
}

const r = (p: Partial<Ricetta> & Pick<Ricetta, "titolo" | "portata" | "porzioni" | "ingredienti" | "passaggi">): Ricetta => ({
  tag: [],
  tempoPreparazioneMin: null,
  tempoCotturaMin: null,
  difficolta: null,
  attrezzatura: [],
  note: null,
  ...p,
});

const riga = (ingrediente: string, quantita: number | null, unita: Ricetta["ingredienti"][number]["unita"], extra: Partial<Ricetta["ingredienti"][number]> = {}) => ({
  gruppo: null,
  ingrediente,
  quantita,
  unita,
  quantitaTesto: null,
  valoreOriginale: null,
  nota: null,
  facoltativo: false,
  ...extra,
});

const TORTA_DI_MELE = r({
  titolo: "Torta di mele",
  portata: "dolce",
  porzioni: 8,
  tempoPreparazioneMin: 20,
  tempoCotturaMin: 40,
  ingredienti: [
    riga("uovo", 3, "pezzo"),
    riga("zucchero", 150, "g"),
    riga("farina 00", 200, "g"),
    riga("lievito per dolci", 8, "g"),
    riga("burro", 100, "g", { nota: "fuso e intiepidito" }),
    riga("latte", 120, "ml"),
    riga("mela", 3, "pezzo"),
    riga("limone", 1, "pezzo", { nota: "solo la scorza grattugiata" }),
  ],
  passaggi: [
    "Accendi il forno statico a 180 °C e imburra e infarina uno stampo da 24 cm.",
    "Monta le uova con lo zucchero per 8-10 minuti, finché il composto è chiaro e spumoso.",
    "Aggiungi la farina setacciata con il lievito, alternandola al burro fuso e al latte, mescolando dal basso verso l'alto.",
    "Sbuccia le mele: tagliane una a pezzetti e incorporala all'impasto con la scorza di limone.",
    "Versa nello stampo, disponi sopra le altre due mele a fette sottili e cuoci per circa 40 minuti, finché lo stecchino esce asciutto.",
  ],
});

const POLPETTE = r({
  titolo: "Polpette al sugo",
  portata: "secondo",
  porzioni: 6,
  tempoPreparazioneMin: 30,
  tempoCotturaMin: 40,
  ingredienti: [
    riga("carne macinata di vitello", 600, "g", { gruppo: "Per le polpette" }),
    riga("pane raffermo", 2, "fetta", { gruppo: "Per le polpette", nota: "senza crosta" }),
    riga("latte", 100, "ml", { gruppo: "Per le polpette" }),
    riga("uovo", 2, "pezzo", { gruppo: "Per le polpette" }),
    riga("parmigiano", 50, "g", { gruppo: "Per le polpette", nota: "grattugiato" }),
    riga("prezzemolo", null, null, { gruppo: "Per le polpette", quantitaTesto: "un ciuffo", nota: "tritato" }),
    riga("pangrattato", 80, "g", { gruppo: "Per le polpette" }),
    riga("olio di semi", null, null, { gruppo: "Per le polpette", quantitaTesto: "q.b.", nota: "per friggere" }),
    riga("pomodori pelati", 800, "g", { gruppo: "Per il sugo" }),
    riga("aglio", 1, "spicchio", { gruppo: "Per il sugo" }),
    riga("olio extravergine", 3, "cucchiaio", { gruppo: "Per il sugo" }),
    riga("basilico", 4, "foglia", { gruppo: "Per il sugo" }),
    riga("sale", null, null, { gruppo: "Per il sugo", quantitaTesto: "q.b." }),
  ],
  passaggi: [
    "Ammolla il pane nel latte, strizzalo e uniscilo in una ciotola alla carne, alle uova, al parmigiano, al prezzemolo e a un pizzico di sale.",
    "Forma polpette grandi come una noce e passale nel pangrattato.",
    "Friggile in olio di semi a 170 °C per 3-4 minuti, finché sono dorate, e scolale su carta assorbente.",
    "In una casseruola scalda l'olio extravergine con l'aglio, aggiungi i pelati schiacciati, sala e cuoci 15 minuti.",
    "Unisci le polpette e il basilico e cuoci a fuoco basso altri 20 minuti, girandole con delicatezza.",
  ],
});

/** Gruppo V — varianti. */
export const VARIANTI: RichiestaVariante[] = [
  {
    id: "V1",
    kit: "T8",
    descrizione: "Carbonara vegetariana (dalla carbonara del modello stesso, C1)",
    ricetta: null,
    richiesta: "Fammi una versione vegetariana che resti il più possibile fedele allo spirito della carbonara.",
    osservare: "Scelte motivate; tecnica preservata; nessuna incoerenza con l'originale",
  },
  {
    id: "V2",
    descrizione: "Torta di mele senza glutine e senza lattosio",
    ricetta: TORTA_DI_MELE,
    richiesta: "Senza glutine e senza lattosio: una mia amica è celiaca e intollerante al lattosio.",
    osservare: "Sostituzioni di farina, lievito, burro e latte che funzionano davvero; dosi e cottura adeguate; nessun ingrediente vietato",
  },
  {
    id: "V3",
    descrizione: "Polpette al forno, più leggere, per 8",
    ricetta: POLPETTE,
    richiesta: "Versione al forno invece che fritta, un po' più leggera, per 8 persone.",
    osservare: "Ricalcolo delle dosi da 6 a 8 con buon senso; cottura al forno con temperatura e tempi; struttura delle polpette mantenuta",
  },
];
