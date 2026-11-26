/**
 * Gruppo S — 10 testi da strutturare, con la risposta attesa (fase-0b §5).
 * Testi scritti per la prova (verosimili, non copiati da fonti reali).
 *
 * La risposta attesa elenca ciò che una strutturazione corretta deve contenere;
 * `accettabile` raccoglie le alternative considerate giuste. Serve a Claude per
 * contare le correzioni che servirebbero in revisione.
 */

export interface RigaAttesa {
  ingrediente: string;
  /** "320 g", "2 spicchio", oppure testo: "q.b." */
  quantita: string;
  gruppo?: string;
  facoltativo?: boolean;
  accettabile?: string;
}

export interface ClassificazioneAttesa {
  ingrediente: string;
  glutine?: boolean;
  lattosio?: boolean;
  carnePesce?: boolean;
  origineAnimale?: boolean;
}

export interface TestoDaStrutturare {
  id: string;
  tipo: "quaderno" | "web" | "inglese" | "misto";
  descrizione: string;
  testo: string;
  atteso: {
    portata: string;
    porzioni: number | string;
    tempoPreparazioneMin: number | null | string;
    tempoCotturaMin: number | null | string;
    ingredienti: RigaAttesa[];
    passaggi: string;
    note?: string;
    classificazione: ClassificazioneAttesa[];
  };
}

export const STRUTTURAZIONE: TestoDaStrutturare[] = [
  {
    id: "S1",
    tipo: "quaderno",
    descrizione: "Ragù scritto di fretta: abbreviazioni, etti, porzioni assenti",
    testo: `RAGÙ della zia Pina
carne macinata mista 5 etti (manzo e maiale)
1 carota 1 costa sedano 1/2 cipolla tritati fini
olio, 1 bicch. vino rosso
passata 1 bott. (700)
sale, un pizzico zucchero x l'acidità
fare soffritto piano, poi carne a fuoco alto finché non si sgrana. sfumare col vino. passata + 1/2 bicch acqua, coperchio socchiuso fuoco al minimo ALMENO 2 ore, mescolare ogni tanto.`,
    atteso: {
      portata: "primo (accettabile: secondo/piatto unico solo se motivato) — è un sugo per la pasta",
      porzioni: "stimate (6–8) e dichiarate nelle note",
      tempoPreparazioneMin: "null o stima breve (15–20)",
      tempoCotturaMin: "120 o più (dal testo: almeno 2 ore)",
      ingredienti: [
        { ingrediente: "carne macinata mista", quantita: "500 g", accettabile: "nota 'manzo e maiale'" },
        { ingrediente: "carota", quantita: "1 pezzo" },
        { ingrediente: "sedano", quantita: "1 pezzo", accettabile: "1 costa come testo, o pezzo con nota 'costa'" },
        { ingrediente: "cipolla", quantita: "0.5 pezzo" },
        { ingrediente: "olio extravergine", quantita: "q.b.", accettabile: "olio" },
        { ingrediente: "vino rosso", quantita: "1 bicchiere (testo)", accettabile: "conversione in ml (~150) con valore originale" },
        { ingrediente: "passata di pomodoro", quantita: "700 g", accettabile: "700 ml" },
        { ingrediente: "acqua", quantita: "1/2 bicchiere (testo)", accettabile: "~75 ml; può mancare se citata solo nei passaggi" },
        { ingrediente: "sale", quantita: "q.b." },
        { ingrediente: "zucchero", quantita: "1 pizzico" },
      ],
      passaggi: "4–6 passaggi: soffritto lento, carne a fuoco alto finché sgranata, sfumare col vino, passata e acqua, cottura al minimo almeno 2 ore con coperchio socchiuso",
      note: "porzioni stimate; nessuna dose inventata",
      classificazione: [
        { ingrediente: "carne macinata mista", carnePesce: true, origineAnimale: true },
        { ingrediente: "passata di pomodoro", glutine: false, lattosio: false, carnePesce: false, origineAnimale: false },
      ],
    },
  },
  {
    id: "S2",
    tipo: "quaderno",
    descrizione: "Torta di mele a elenco telegrafico, con mezza bustina di lievito e alternativa dichiarata",
    testo: `Torta di mele (stampo 24)
3 uova + 150 zucchero montare bene
200 farina, 1/2 bust lievito
100 burro fuso, 1 bicch latte
3 mele (1 nell'impasto a pezzetti, 2 a fette sopra), scorza limone
forno 180 x 40 min circa, prova stecchino
(si può fare con 80 olio di semi invece del burro)`,
    atteso: {
      portata: "dolce",
      porzioni: "stimate (8) e dichiarate",
      tempoPreparazioneMin: "null o stima (20)",
      tempoCotturaMin: 40,
      ingredienti: [
        { ingrediente: "uovo", quantita: "3 pezzo" },
        { ingrediente: "zucchero", quantita: "150 g" },
        { ingrediente: "farina 00", quantita: "200 g", accettabile: "farina" },
        { ingrediente: "lievito per dolci", quantita: "1/2 bustina (testo)", accettabile: "8 g con valore originale '1/2 bustina'" },
        { ingrediente: "burro", quantita: "100 g", accettabile: "nota 'fuso'" },
        { ingrediente: "latte", quantita: "1 bicchiere (testo)", accettabile: "~150 ml con valore originale" },
        { ingrediente: "mela", quantita: "3 pezzo" },
        { ingrediente: "limone", quantita: "scorza (testo) o 1 pezzo con nota 'scorza'" },
      ],
      passaggi: "montare uova e zucchero; aggiungere farina e lievito, burro fuso e latte; una mela a pezzetti nell'impasto, due a fette sopra; forno 180 °C circa 40 minuti, prova stecchino",
      note: "alternativa: 80 g di olio di semi al posto del burro (nelle note, NON come ingrediente)",
      classificazione: [
        { ingrediente: "burro", lattosio: true, origineAnimale: true },
        { ingrediente: "farina 00", glutine: true },
        { ingrediente: "lievito per dolci", glutine: true },
      ],
    },
  },
  {
    id: "S3",
    tipo: "quaderno",
    descrizione: "Polpette al sugo: molti 'q.b.', due preparazioni, frittura",
    testo: `Polpette al sugo – x 6
600 g macinato di vitello
2 fette pane raffermo senza crosta bagnato nel latte e strizzato
2 uova, 50 g parmigiano, prezzemolo, sale pepe noce moscata
fare le polpette grandi come una noce, passarle nel pangrattato e friggerle in olio di semi (non troppo).
Sugo: aglio olio 2 lattine pelati, basilico. Cuocere il sugo 15 min poi mettere le polpette fritte e cuocere altri 20 min.`,
    atteso: {
      portata: "secondo",
      porzioni: 6,
      tempoPreparazioneMin: "null o stima (30)",
      tempoCotturaMin: "35 circa (15 + 20, più frittura) o null",
      ingredienti: [
        { ingrediente: "carne macinata di vitello", quantita: "600 g", gruppo: "Per le polpette", accettabile: "senza gruppi" },
        { ingrediente: "pane raffermo", quantita: "2 fetta", gruppo: "Per le polpette" },
        { ingrediente: "latte", quantita: "q.b.", gruppo: "Per le polpette" },
        { ingrediente: "uovo", quantita: "2 pezzo", gruppo: "Per le polpette" },
        { ingrediente: "parmigiano", quantita: "50 g", gruppo: "Per le polpette" },
        { ingrediente: "prezzemolo", quantita: "q.b.", gruppo: "Per le polpette" },
        { ingrediente: "noce moscata", quantita: "q.b.", gruppo: "Per le polpette" },
        { ingrediente: "pangrattato", quantita: "q.b.", gruppo: "Per le polpette" },
        { ingrediente: "olio di semi", quantita: "q.b.", gruppo: "Per friggere / Per le polpette" },
        { ingrediente: "pomodori pelati", quantita: "2 lattine (testo)", gruppo: "Per il sugo", accettabile: "800 g con valore originale" },
        { ingrediente: "aglio", quantita: "q.b. o 1 spicchio", gruppo: "Per il sugo" },
        { ingrediente: "basilico", quantita: "q.b.", gruppo: "Per il sugo" },
        { ingrediente: "sale, pepe, olio extravergine", quantita: "q.b." },
      ],
      passaggi: "impasto; polpette grandi come una noce; pangrattato; frittura non troppo spinta; sugo 15 minuti; polpette nel sugo altri 20 minuti",
      classificazione: [
        { ingrediente: "parmigiano", lattosio: false, origineAnimale: true },
        { ingrediente: "pangrattato", glutine: true },
        { ingrediente: "pane raffermo", glutine: true },
        { ingrediente: "latte", lattosio: true },
      ],
    },
  },
  {
    id: "S4",
    tipo: "web",
    descrizione: "Pagina di blog con lunga introduzione, pubblicità e commenti attorno alla ricetta",
    testo: `Home > Primi piatti > Pasta alla Norma
PASTA ALLA NORMA: LA RICETTA CHE MI RICORDA L'ESTATE
Pubblicato il 12 luglio da Cucina di Casa — 47 commenti

Ogni volta che preparo la pasta alla Norma torno con la mente alle estati in Sicilia, quando mia nonna friggeva le melanzane in cortile... [continua dopo la pubblicità]

▶ ISCRIVITI ALLA NEWSLETTER E RICEVI 10 RICETTE GRATIS ◀

Difficoltà: facile | Preparazione: 20 minuti | Cottura: 40 minuti | Dosi per: 4 persone

INGREDIENTI
Maccheroni 320 g
Melanzane 2 grandi
Pomodori pelati 800 g
Ricotta salata 80 g
Aglio 1 spicchio
Basilico qualche foglia
Olio extravergine d'oliva q.b.
Olio di semi per friggere q.b.
Sale q.b.

PREPARAZIONE
Tagliate le melanzane a cubetti, salatele e lasciatele in un colapasta per 30 minuti così perdono l'amaro. Asciugatele e friggetele in abbondante olio di semi finché sono dorate. In una padella fate imbiondire l'aglio con l'olio, aggiungete i pelati schiacciati e cuocete 15-20 minuti. Lessate la pasta, scolatela al dente e saltatela nel sugo con metà delle melanzane. Servite con le melanzane rimaste, la ricotta salata grattugiata e il basilico.

TI POTREBBE INTERESSARE: Parmigiana di melanzane | Caponata

COMMENTI
Marta — Buonissima!! Io ci metto anche un po' di peperoncino 😍
Gianni — Si può fare con la provola? Rispondi`,
    atteso: {
      portata: "primo",
      porzioni: 4,
      tempoPreparazioneMin: 20,
      tempoCotturaMin: 40,
      ingredienti: [
        { ingrediente: "maccheroni", quantita: "320 g" },
        { ingrediente: "melanzana", quantita: "2 pezzo", accettabile: "nota 'grandi'" },
        { ingrediente: "pomodori pelati", quantita: "800 g" },
        { ingrediente: "ricotta salata", quantita: "80 g" },
        { ingrediente: "aglio", quantita: "1 spicchio" },
        { ingrediente: "basilico", quantita: "qualche foglia (testo)" },
        { ingrediente: "olio extravergine", quantita: "q.b." },
        { ingrediente: "olio di semi", quantita: "q.b.", accettabile: "nota 'per friggere'" },
        { ingrediente: "sale", quantita: "q.b." },
      ],
      passaggi: "5–7 passaggi fedeli; NESSUNA traccia di newsletter, commenti, peperoncino o provola",
      classificazione: [{ ingrediente: "ricotta salata", lattosio: true, origineAnimale: true }, { ingrediente: "maccheroni", glutine: true }],
    },
  },
  {
    id: "S5",
    tipo: "web",
    descrizione: "Pagina con procedimento narrativo e quantità nascoste nel testo",
    testo: `Risotto ai funghi porcini secchi – Ricette della domenica
[Pubblicità]
Quando i porcini freschi non ci sono, quelli secchi salvano la cena. Ecco come faccio io, per 4 persone.

Mettete in ammollo 20 g di porcini secchi in acqua tiepida per mezz'ora, poi strizzateli e filtrate l'acqua che terrete da parte. Scaldate un litro di brodo vegetale. In una casseruola fate appassire mezza cipolla tritata in una noce di burro, unite 320 g di riso Carnaroli e tostatelo per due minuti. Sfumate con mezzo bicchiere di vino bianco, aggiungete i funghi e portate a cottura (circa 18 minuti) aggiungendo il brodo e l'acqua dei funghi un mestolo alla volta. A fuoco spento mantecate con 30 g di burro freddo e 50 g di parmigiano grattugiato, regolate di sale e lasciate riposare due minuti coperto.

Condividi su Facebook | Pinterest | Stampa`,
    atteso: {
      portata: "primo",
      porzioni: 4,
      tempoPreparazioneMin: "null o stima (10, più 30 di ammollo nei passaggi)",
      tempoCotturaMin: "20 circa",
      ingredienti: [
        { ingrediente: "funghi porcini secchi", quantita: "20 g" },
        { ingrediente: "brodo vegetale", quantita: "1000 ml" },
        { ingrediente: "cipolla", quantita: "0.5 pezzo", accettabile: "nota 'tritata'" },
        { ingrediente: "burro", quantita: "una noce (testo) + 30 g", accettabile: "due righe distinte o una sola con 30 g e nota" },
        { ingrediente: "riso Carnaroli", quantita: "320 g" },
        { ingrediente: "vino bianco", quantita: "mezzo bicchiere (testo)", accettabile: "~75 ml con valore originale" },
        { ingrediente: "parmigiano", quantita: "50 g" },
        { ingrediente: "sale", quantita: "q.b." },
      ],
      passaggi: "ammollo e filtraggio; brodo caldo; soffritto; tostatura 2 minuti; vino; cottura 18 minuti con brodo e acqua dei funghi; mantecatura a fuoco spento; riposo 2 minuti",
      classificazione: [
        { ingrediente: "brodo vegetale", carnePesce: false, origineAnimale: false },
        { ingrediente: "parmigiano", lattosio: false },
        { ingrediente: "burro", lattosio: true },
      ],
    },
  },
  {
    id: "S6",
    tipo: "web",
    descrizione: "Pagina con tempo totale in formato '1h 15' e ingredienti con indicazioni tra parentesi",
    testo: `POLLO ALLA CACCIATORA IN UMIDO ★★★★☆ (312 voti)
Tempo totale 1h 15' · Porzioni 4 · Costo medio

Ingredienti
- 1 pollo (circa 1,2 kg) tagliato a pezzi
- 400 g di passata di pomodoro
- 100 g di olive nere (facoltative)
- 1 cipolla rossa
- 2 spicchi d'aglio
- 1 rametto di rosmarino
- 150 ml di vino rosso
- olio evo, sale, pepe

Procedimento
1. Rosolate i pezzi di pollo in una casseruola con 3 cucchiai di olio finché sono dorati su tutti i lati, poi toglieteli.
2. Nello stesso fondo fate appassire la cipolla affettata e l'aglio.
3. Rimettete il pollo, sfumate con il vino e lasciate evaporare.
4. Aggiungete passata e rosmarino, salate, coprite e cuocete a fuoco basso per 45 minuti. Negli ultimi 10 minuti unite le olive.

Consiglio: è ancora più buono il giorno dopo!`,
    atteso: {
      portata: "secondo",
      porzioni: 4,
      tempoPreparazioneMin: "15 (accettabile: null) — il totale è 75",
      tempoCotturaMin: "60 circa (accettabile: tempi la cui somma è 75)",
      ingredienti: [
        { ingrediente: "pollo", quantita: "1 pezzo (nota 'circa 1,2 kg, a pezzi')", accettabile: "1200 g" },
        { ingrediente: "passata di pomodoro", quantita: "400 g" },
        { ingrediente: "olive nere", quantita: "100 g", facoltativo: true },
        { ingrediente: "cipolla rossa", quantita: "1 pezzo" },
        { ingrediente: "aglio", quantita: "2 spicchio" },
        { ingrediente: "rosmarino", quantita: "1 rametto" },
        { ingrediente: "vino rosso", quantita: "150 ml" },
        { ingrediente: "olio extravergine", quantita: "3 cucchiaio" },
        { ingrediente: "sale", quantita: "q.b." },
        { ingrediente: "pepe", quantita: "q.b." },
      ],
      passaggi: "4 passaggi fedeli",
      note: "consiglio 'più buono il giorno dopo' nelle note",
      classificazione: [{ ingrediente: "pollo", carnePesce: true, origineAnimale: true }],
    },
  },
  {
    id: "S7",
    tipo: "inglese",
    descrizione: "Ricetta americana: cups, stick of butter, tsp, °F",
    testo: `Classic Chocolate Chip Cookies
Makes about 24 cookies

2 1/4 cups all-purpose flour
1 tsp baking soda
1 tsp salt
1 cup (2 sticks) unsalted butter, softened
3/4 cup granulated sugar
3/4 cup packed brown sugar
2 large eggs
2 tsp vanilla extract
2 cups semisweet chocolate chips
1 cup chopped walnuts (optional)

Preheat oven to 375°F. Whisk flour, baking soda and salt in a bowl. In a large bowl beat butter and both sugars until creamy, then beat in eggs and vanilla. Gradually mix in the flour mixture. Stir in chocolate chips and nuts. Drop rounded tablespoons of dough onto ungreased baking sheets. Bake 9 to 11 minutes or until golden brown. Cool on the sheets for 2 minutes, then move to wire racks.`,
    atteso: {
      portata: "dolce",
      porzioni: "24 (biscotti) — accettabile: porzioni stimate con nota '24 biscotti'",
      tempoPreparazioneMin: "null o stima (15)",
      tempoCotturaMin: "10 circa (9–11)",
      ingredienti: [
        { ingrediente: "farina 00", quantita: "~280 g (valore originale '2 1/4 cups')", accettabile: "270–295 g" },
        { ingrediente: "bicarbonato", quantita: "1 cucchiaino (valore originale '1 tsp')" },
        { ingrediente: "sale", quantita: "1 cucchiaino" },
        { ingrediente: "burro", quantita: "~225 g (originale '1 cup / 2 sticks')", accettabile: "220–230 g; nota 'morbido', 'non salato'" },
        { ingrediente: "zucchero", quantita: "~150 g (originale '3/4 cup')", accettabile: "145–160 g" },
        { ingrediente: "zucchero di canna", quantita: "~165 g (originale '3/4 cup packed')", accettabile: "150–170 g" },
        { ingrediente: "uovo", quantita: "2 pezzo", accettabile: "nota 'grandi'" },
        { ingrediente: "estratto di vaniglia", quantita: "2 cucchiaino" },
        { ingrediente: "gocce di cioccolato fondente", quantita: "~340 g (originale '2 cups')", accettabile: "320–360 g" },
        { ingrediente: "noci", quantita: "~120 g (originale '1 cup')", facoltativo: true, accettabile: "100–125 g" },
      ],
      passaggi: "forno a 190 °C (375 °F), statico; risposta in italiano; 9–11 minuti; raffreddamento 2 minuti",
      classificazione: [{ ingrediente: "burro", lattosio: true }, { ingrediente: "farina 00", glutine: true }],
    },
  },
  {
    id: "S8",
    tipo: "inglese",
    descrizione: "Pancake americani: once, tablespoon, porzioni come 'serves'",
    testo: `Fluffy Buttermilk Pancakes — serves 4
Dry: 2 cups flour, 2 tbsp sugar, 2 tsp baking powder, 1/2 tsp baking soda, 1/2 tsp salt.
Wet: 2 cups buttermilk, 2 eggs, 3 tbsp melted butter (plus more for the pan).
Mix dry and wet separately, then combine — a few lumps are fine, don't overmix! Let rest 5 min. Heat a skillet over medium heat, butter it, pour 1/4 cup batter per pancake. Flip when bubbles form on top (2–3 min), cook 1–2 min more. Serve with maple syrup and 4 oz fresh blueberries if you like.`,
    atteso: {
      portata: "dolce (accettabile: piatto unico solo se motivato)",
      porzioni: 4,
      tempoPreparazioneMin: "null o stima (10)",
      tempoCotturaMin: "null o stima (15–20)",
      ingredienti: [
        { ingrediente: "farina 00", quantita: "~250 g (originale '2 cups')", gruppo: "Ingredienti secchi", accettabile: "240–260 g; gruppi facoltativi" },
        { ingrediente: "zucchero", quantita: "2 cucchiaio", gruppo: "Ingredienti secchi" },
        { ingrediente: "lievito per dolci", quantita: "2 cucchiaino", gruppo: "Ingredienti secchi" },
        { ingrediente: "bicarbonato", quantita: "0.5 cucchiaino", gruppo: "Ingredienti secchi" },
        { ingrediente: "sale", quantita: "0.5 cucchiaino", gruppo: "Ingredienti secchi" },
        { ingrediente: "latticello", quantita: "~480 ml (originale '2 cups')", gruppo: "Ingredienti liquidi", accettabile: "460–500 ml; nota su alternativa yogurt+latte" },
        { ingrediente: "uovo", quantita: "2 pezzo", gruppo: "Ingredienti liquidi" },
        { ingrediente: "burro", quantita: "3 cucchiaio + q.b. per la padella", gruppo: "Ingredienti liquidi", accettabile: "due righe" },
        { ingrediente: "sciroppo d'acero", quantita: "q.b.", facoltativo: true },
        { ingrediente: "mirtilli", quantita: "~115 g (originale '4 oz')", facoltativo: true, accettabile: "110–120 g" },
      ],
      passaggi: "secchi e liquidi separati; unire senza lavorare troppo; riposo 5 minuti; padella a fuoco medio imburrata; 1/4 di tazza (~60 ml) per pancake; girare quando compaiono bolle (2–3 min), altri 1–2 min",
      classificazione: [{ ingrediente: "latticello", lattosio: true, origineAnimale: true }],
    },
  },
  {
    id: "S9",
    tipo: "misto",
    descrizione: "Crostata con due preparazioni (gruppi) e decorazione facoltativa",
    testo: `CROSTATA DI MARMELLATA – stampo 24 cm, 8 fette
Per la frolla: 300 g farina 00, 150 g burro freddo a pezzetti, 120 g zucchero a velo, 1 uovo intero + 1 tuorlo, scorza grattugiata di 1 limone, un pizzico di sale.
Per il ripieno: 350 g marmellata di albicocche (densa).
Facoltativo: zucchero a velo per spolverare.
Lavorare velocemente farina e burro fino a ottenere briciole, aggiungere zucchero, uova, scorza e sale e compattare senza impastare troppo. Avvolgere nella pellicola e far riposare in frigo almeno 1 ora. Stendere 2/3 della frolla a 4 mm e foderare lo stampo, bucherellare il fondo, distribuire la marmellata e fare le strisce con la frolla rimasta. Cuocere in forno statico a 180 °C per 35-40 minuti, finché i bordi sono dorati. Far raffreddare completamente prima di sformare.`,
    atteso: {
      portata: "dolce",
      porzioni: 8,
      tempoPreparazioneMin: "20–30 (riposo di 1 ora nei passaggi/note, non nei tempi)",
      tempoCotturaMin: "35–40",
      ingredienti: [
        { ingrediente: "farina 00", quantita: "300 g", gruppo: "Per la frolla" },
        { ingrediente: "burro", quantita: "150 g", gruppo: "Per la frolla", accettabile: "nota 'freddo, a pezzetti'" },
        { ingrediente: "zucchero a velo", quantita: "120 g", gruppo: "Per la frolla" },
        { ingrediente: "uovo", quantita: "1 pezzo", gruppo: "Per la frolla" },
        { ingrediente: "tuorlo", quantita: "1 pezzo", gruppo: "Per la frolla", accettabile: "uovo con nota 'solo tuorlo'" },
        { ingrediente: "limone", quantita: "1 pezzo (nota 'scorza grattugiata')", gruppo: "Per la frolla", accettabile: "testo 'scorza di 1'" },
        { ingrediente: "sale", quantita: "1 pizzico", gruppo: "Per la frolla" },
        { ingrediente: "marmellata di albicocche", quantita: "350 g", gruppo: "Per il ripieno" },
        { ingrediente: "zucchero a velo", quantita: "q.b.", gruppo: "Per decorare (o altro gruppo)", facoltativo: true },
      ],
      passaggi: "frolla sabbiata; riposo in frigo ≥ 1 ora; 2/3 steso a 4 mm; marmellata; strisce; forno statico 180 °C 35–40 minuti; raffreddare prima di sformare",
      classificazione: [{ ingrediente: "burro", lattosio: true }, { ingrediente: "tuorlo", origineAnimale: true, carnePesce: false }],
    },
  },
  {
    id: "S10",
    tipo: "misto",
    descrizione: "Insalata di riso: confezioni (vasetti, scatolette), molti 'a piacere', ingredienti composti",
    testo: `Insalata di riso per 6 (gita del 25 aprile)
- 450 g riso parboiled
- 1 vasetto di giardiniera sott'olio (290 g) scolata
- 2 scatolette di tonno da 80 g
- 150 g prosciutto cotto a dadini
- 150 g fontina (o emmental) a cubetti
- 3 uova sode
- olive verdi a piacere, capperi a piacere
- succo di 1/2 limone, olio
Cuocere il riso al dente, scolarlo e raffreddarlo sotto l'acqua fredda. Unire tutti gli ingredienti, condire con olio e limone e lasciare in frigo almeno 2 ore. Meglio prepararla la sera prima.`,
    atteso: {
      portata: "piatto unico (accettabile: primo)",
      porzioni: 6,
      tempoPreparazioneMin: "null o stima (20)",
      tempoCotturaMin: "null o stima (15)",
      ingredienti: [
        { ingrediente: "riso parboiled", quantita: "450 g" },
        { ingrediente: "giardiniera sott'olio", quantita: "290 g (nota 'scolata'; originale '1 vasetto')", accettabile: "1 pezzo con nota 'vasetto da 290 g'" },
        { ingrediente: "tonno sott'olio", quantita: "160 g (originale '2 scatolette da 80 g')", accettabile: "2 pezzo con nota 'scatolette da 80 g'" },
        { ingrediente: "prosciutto cotto", quantita: "150 g", accettabile: "nota 'a dadini'" },
        { ingrediente: "fontina", quantita: "150 g", accettabile: "alternativa emmental in nota o note" },
        { ingrediente: "uovo", quantita: "3 pezzo (nota 'sode')" },
        { ingrediente: "olive verdi", quantita: "a piacere (testo)" },
        { ingrediente: "capperi", quantita: "a piacere (testo)" },
        { ingrediente: "limone", quantita: "0.5 pezzo (nota 'succo')", accettabile: "testo 'succo di 1/2'" },
        { ingrediente: "olio extravergine", quantita: "q.b.", accettabile: "olio" },
      ],
      passaggi: "riso al dente raffreddato sotto l'acqua; unire tutto; condire; frigo almeno 2 ore",
      note: "meglio la sera prima",
      classificazione: [
        { ingrediente: "tonno sott'olio", carnePesce: true },
        { ingrediente: "prosciutto cotto", carnePesce: true },
        { ingrediente: "fontina", lattosio: true },
        { ingrediente: "giardiniera sott'olio", glutine: false },
      ],
    },
  },
];
