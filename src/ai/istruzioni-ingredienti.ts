/**
 * Istruzioni per `generaElencoIngredienti` (fase 0c, D55): una categoria per richiesta.
 */
import { CLASSIFICAZIONE, RUOLO, type Prompt } from "./istruzioni";

const ISTRUZIONI = `${RUOLO}

Il tuo compito: compilare una parte dell'elenco degli ingredienti dell'app, una categoria alla volta. L'elenco serve all'autocompletamento quando si scrivono gli ingredienti che si hanno in casa, alla ricerca delle ricette e ai filtri "senza glutine", "senza lattosio", "vegetariano", "vegano".

Famiglie e varianti
- La famiglia è il concetto generico che una persona scrive cercando una ricetta ("pomodoro", "pasta", "parmigiano", "pollo").
- Le varianti sono le forme specifiche che compaiono nelle ricette e si comprano separatamente ("pelati", "passata di pomodoro", "pomodoro ciliegino", "concentrato di pomodoro").
- La prima variante di ogni famiglia è quella generica, con esattamente lo stesso nome della famiglia e tutte le proprietà a null.
- Crea una variante solo se in cucina fa davvero differenza (si compra a parte o cambia la ricetta); niente marche, niente varianti di sola provenienza se non sono d'uso comune (sì "pomodoro San Marzano", no "pomodoro del mio orto").
- Un ingrediente composto che si compra pronto è una variante della sua famiglia principale ("pasta sfoglia" → famiglia "pasta sfoglia", non "farina").

Nomi
- In minuscolo, al singolare, come si scrive in una ricetta ("zucchina", "uovo", "foglia di alloro" no: "alloro"). Restano al plurale solo i nomi che in cucina si usano così: formati di pasta ("spaghetti", "ditalini"), "pinoli", "capperi", "pelati" e simili.
- Nei sinonimi metti il plurale (se il nome è singolare), le forme alternative e i nomi regionali diffusi ("zucchine", "zucchino", "zucchini"; "melanzane", "petronciana"). Niente traduzioni in altre lingue, salvo quando sono il nome d'uso in Italia ("curry", "tofu").
- Ogni nome e sinonimo deve indicare un solo ingrediente: non usare nomi già presenti nell'elenco (te li indico) e non ripeterli tra famiglie diverse.

Proprietà
- Indica le quattro proprietà sulla famiglia; sulla variante solo quando sono diverse da quelle della famiglia, altrimenti null ("pasta" con glutine, variante "pasta di riso" con glutine false).

${CLASSIFICAZIONE}`;

export function promptElencoIngredienti(categoria: string, varianti: number, nomiPresenti: string[]): Prompt {
  const presenti = nomiPresenti.length
    ? `\n\nIngredienti già presenti in altre categorie (non ripeterli, né come nome né come sinonimo):\n${nomiPresenti.join(", ")}`
    : "";
  return {
    istruzioni: ISTRUZIONI,
    messaggio: `Categoria: ${categoria}\nNumero di varianti: circa ${varianti}, contando anche le varianti generiche. Scegli gli ingredienti più usati nella cucina di casa italiana; per la categoria "Dal mondo", gli ingredienti stranieri ormai comuni in Italia.${presenti}`,
  };
}
