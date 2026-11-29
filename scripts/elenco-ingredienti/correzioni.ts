/**
 * Correzioni all'elenco dopo la revisione dell'utente (fase 0c, 2026-11-29).
 * Applicate sopra l'elenco generato + le modifiche fatte nella pagina di revisione.
 *
 * Indicazioni dell'utente:
 * - salumi senza lattosio, tranne prosciutto cotto e gli affettati di pollo e tacchino;
 * - pangrattato senza lattosio;
 * - correggere gli altri errori segnalati da Claude (lacune, incoerenze, proprietà).
 */
import type { Categoria, ElencoCategoria, FamigliaElenco, VarianteElenco } from "../../src/domain/ingredienti";

type Elenchi = Map<Categoria, ElencoCategoria>;
type Prop = Partial<Pick<VarianteElenco, "glutine" | "lattosio" | "carnePesce" | "origineAnimale">>;

const v = (nome: string, sinonimi: string[] = [], p: Prop = {}): VarianteElenco => ({
  nome, glutine: null, lattosio: null, carnePesce: null, origineAnimale: null, sinonimi, ...p,
});
const fam = (nome: string, p: string, varianti: VarianteElenco[]): FamigliaElenco => ({
  nome,
  glutine: p.includes("G"),
  lattosio: p.includes("L"),
  carnePesce: p.includes("C"),
  origineAnimale: p.includes("A"),
  varianti,
});

export function applicaCorrezioni(e: Elenchi): string[] {
  const fatto: string[] = [];
  const cerca = (nome: string): [Categoria, FamigliaElenco] => {
    for (const [c, el] of e) {
      const f = el.famiglie.find((x) => x.nome === nome);
      if (f) return [c, f];
    }
    throw new Error(`famiglia non trovata: "${nome}"`);
  };
  const famiglia = (nome: string) => cerca(nome)[1];
  const variante = (f: string, nome: string) => {
    const x = famiglia(f).varianti.find((y) => y.nome === nome);
    if (!x) throw new Error(`variante non trovata: "${nome}" in "${f}"`);
    return x;
  };
  const aggiungi = (c: Categoria, ...f: FamigliaElenco[]) => {
    e.get(c)!.famiglie.push(...f);
    fatto.push(`+ ${c}: ${f.map((x) => x.nome).join(", ")}`);
  };
  const togli = (nome: string) => {
    const [c] = cerca(nome);
    e.get(c)!.famiglie = e.get(c)!.famiglie.filter((x) => x.nome !== nome);
  };

  // Verdure: nome del pomodoro cancellato per errore nella revisione.
  const senzaNome = e.get("Verdure e ortaggi")!.famiglie.find((f) => f.nome.trim() === "");
  if (senzaNome) {
    senzaNome.nome = "pomodoro";
    const generica = senzaNome.varianti.find((x) => x.nome.trim() === "");
    if (generica) generica.nome = "pomodoro";
    fatto.push("~ ripristinato il nome della famiglia \"pomodoro\"");
  }
  const friggitello = variante("peperone", "friggitello");
  friggitello.sinonimi = ["friggitelli", "peperone friggitello", "peperoni friggitelli"];
  fatto.push("~ friggitello: tolti i sinonimi dubbi");
  aggiungi("Verdure e ortaggi",
    fam("fungo", "", [
      v("fungo", ["funghi"]),
      v("fungo champignon", ["funghi champignon", "champignon", "prataiolo", "prataioli"]),
      v("fungo porcino", ["funghi porcini", "porcino", "porcini"]),
      v("fungo porcino secco", ["funghi porcini secchi", "porcini secchi", "porcino secco"]),
    ]),
    fam("mais", "", [v("mais", ["granturco", "granoturco"]), v("mais in scatola", ["mais dolce", "mais dolce in scatola"])]),
  );

  // Erbe e spezie
  famiglia("curry").glutine = true;
  fatto.push("~ curry: con glutine (miscela che può contenere farina, D87)");
  aggiungi("Erbe aromatiche e spezie",
    fam("coriandolo", "", [v("coriandolo", ["semi di coriandolo"])]),
    fam("ginepro", "", [v("ginepro", ["bacche di ginepro", "bacca di ginepro"])]),
    fam("anice stellato", "", [v("anice stellato", ["anice stellata"])]),
  );

  // Carne e salumi: salumi senza lattosio, tranne prosciutto cotto e affettati di pollo e tacchino.
  famiglia("prosciutto").lattosio = false;
  variante("prosciutto", "prosciutto crudo").lattosio = null;
  variante("prosciutto", "prosciutto cotto").lattosio = true;
  for (const nome of ["salsiccia", "mortadella", "salame", "würstel"]) famiglia(nome).lattosio = false;
  famiglia("pollo").varianti.push(v("petto di pollo affettato", ["petto di pollo arrosto affettato", "affettato di pollo"], { lattosio: true }));
  famiglia("tacchino").varianti.push(v("fesa di tacchino", ["fesa di tacchino affettata", "fesa di tacchino arrosto", "affettato di tacchino"], { lattosio: true }));
  fatto.push("~ salumi senza lattosio, tranne prosciutto cotto, petto di pollo affettato e fesa di tacchino");
  aggiungi("Carne e salumi",
    fam("macinato misto", "CA", [v("macinato misto", ["carne macinata mista", "trita mista", "macinato misto di manzo e maiale"])]),
    fam("lardo", "CA", [v("lardo", ["lardo di colonnata"])]),
    fam("cotechino", "CA", [v("cotechino", ["cotechini"])]),
    fam("anatra", "CA", [v("anatra", ["anatre", "anitra"]), v("petto d'anatra", ["petti d'anatra", "petto di anatra"])]),
  );

  // Latticini e formaggi: un'unica regola, i formaggi non sono carne/pesce (ammessi per "vegetariano").
  famiglia("ricotta").carnePesce = false;
  fatto.push("~ ricotta: non è carne/pesce");
  const formaggio = famiglia("formaggio");
  const daSpostare = (nome: string) => formaggio.varianti.find((x) => x.nome === nome)!;
  const [parmigiano, grana, mozzarella] = ["parmigiano", "grana padano", "mozzarella"].map(daSpostare);
  togli("formaggio");
  aggiungi("Formaggi",
    fam("formaggio", "LA", [v("formaggio", ["formaggi"])]),
    fam("parmigiano", "A", [v("parmigiano", parmigiano.sinonimi)]),
    fam("grana padano", "A", [v("grana padano", grana.sinonimi)]),
    fam("mozzarella", "LA", [
      v("mozzarella", mozzarella.sinonimi),
      v("mozzarella di bufala", ["mozzarelle di bufala", "bufala"]),
      v("fiordilatte", ["fior di latte", "mozzarella fiordilatte"]),
    ]),
    fam("fontina", "LA", [v("fontina", ["fontine"])]),
    fam("taleggio", "LA", [v("taleggio")]),
    fam("provola", "LA", [v("provola", ["provole"]), v("provola affumicata", ["provole affumicate"])]),
  );
  fatto.push("~ \"formaggio\" spostato tra i Formaggi; parmigiano, grana padano e mozzarella diventano famiglie; formaggi non carne/pesce");

  // Pasta, riso e pane
  Object.assign(famiglia("pangrattato"), { lattosio: false, origineAnimale: false });
  fatto.push("~ pangrattato: senza lattosio e senza origine animale");
  aggiungi("Pasta, riso e pane",
    fam("pasta sfoglia", "GLA", [v("pasta sfoglia", ["pasta sfoglia pronta"])]),
    fam("pasta brisée", "GLA", [v("pasta brisée", ["pasta brisé", "brisée"])]),
    fam("pasta frolla", "GLA", [v("pasta frolla", ["frolla", "pasta frolla pronta"])]),
    fam("pasta per pizza", "G", [v("pasta per pizza", ["impasto per pizza", "pasta da pizza"])]),
  );

  // Legumi in scatola
  famiglia("cece").varianti.push(v("ceci in scatola", ["ceci lessati", "ceci precotti"]));
  famiglia("fagiolo").varianti.push(v("fagioli in scatola", ["fagioli lessati", "fagioli precotti"]));
  famiglia("lenticchia").varianti.push(v("lenticchie in scatola", ["lenticchie lessate", "lenticchie precotte"]));
  fatto.push("~ legumi: varianti in scatola per ceci, fagioli e lenticchie");

  // Brodo e dado (regola prudente D87 sui generici)
  aggiungi("Oli, grassi, aceti e condimenti",
    fam("brodo", "CA", [
      v("brodo", ["brodi"]),
      v("brodo vegetale", ["brodo di verdure"], { carnePesce: false, origineAnimale: false }),
      v("brodo di carne", []),
      v("brodo di pollo", []),
    ]),
    fam("dado", "GLCA", [
      v("dado", ["dadi", "dado da brodo"]),
      v("dado vegetale", ["dado di verdure"], { lattosio: false, carnePesce: false, origineAnimale: false }),
    ]),
  );

  // Dolci: marmellata e confettura unite; lievito di birra, lievito madre, savoiardi, amaretti
  const marmellata = variante("marmellata", "marmellata");
  marmellata.sinonimi = [...marmellata.sinonimi, "confettura", "confetture"];
  togli("confettura");
  fatto.push("~ confettura unita a marmellata come sinonimo");
  aggiungi("Dolci e pasticceria",
    fam("lievito di birra", "", [
      v("lievito di birra"),
      v("lievito di birra fresco", ["lievito fresco", "cubetto di lievito"]),
      v("lievito di birra secco", ["lievito secco", "lievito di birra disidratato"]),
    ]),
    fam("lievito madre", "G", [v("lievito madre", ["pasta madre", "licoli"])]),
    fam("savoiardi", "GA", [v("savoiardi", ["savoiardo"])]),
    fam("amaretti", "GA", [v("amaretti", ["amaretto secco"])]),
  );

  // Dal mondo
  aggiungi("Dal mondo",
    fam("sciroppo d'acero", "", [v("sciroppo d'acero")]),
    fam("cocco", "", [v("cocco", ["noce di cocco"]), v("cocco rapè", ["cocco grattugiato", "farina di cocco"])]),
  );

  return fatto;
}
