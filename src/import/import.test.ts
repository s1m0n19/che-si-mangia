import { describe, expect, it } from "vitest";
import { controllaIndirizzo, ipPrivato, social } from "./indirizzi";
import { datiRicetta, metadati, minutiDaDurata, passaggiJsonLd, ricettaJsonLd, testoPerIA, testoPrincipale } from "./pagina";
import { rigaDaTesto, ricettaSenzaIA } from "./righe";

describe("indirizzi (ARCHITETTURA §4.4: solo pagine pubbliche)", () => {
  it("accetta http/https pubblici, anche senza schema", () => {
    expect(controllaIndirizzo("https://www.giallozafferano.it/ricetta/x").ok).toBe(true);
    const r = controllaIndirizzo("cucina.example.org/pasta");
    expect(r.ok && r.url.href).toBe("https://cucina.example.org/pasta");
  });

  it("rifiuta schemi, credenziali, porte e indirizzi interni", () => {
    for (const x of ["ftp://example.org/a", "file:///etc/passwd", "https://u:p@example.org", "https://example.org:8080/", "http://localhost/", "http://127.0.0.1/", "http://10.1.2.3/", "http://169.254.169.254/latest", "http://[::1]/", "http://intranet/", "http://stampante.local/"])
      expect(controllaIndirizzo(x).ok, x).toBe(false);
  });

  it("riconosce gli IP privati v4 e v6", () => {
    expect(ipPrivato("192.168.1.10")).toBe(true);
    expect(ipPrivato("172.20.0.1")).toBe(true);
    expect(ipPrivato("100.64.0.1")).toBe(true);
    expect(ipPrivato("8.8.8.8")).toBe(false);
    expect(ipPrivato("fd00::1")).toBe(true);
    expect(ipPrivato("fe80::1")).toBe(true);
    expect(ipPrivato("::ffff:10.0.0.1")).toBe(true);
    expect(ipPrivato("2a00:1450:4002::200e")).toBe(false);
  });

  it("riconosce i link dei social [D96]", () => {
    expect(social(new URL("https://www.instagram.com/reel/abc/"))).toBe("instagram");
    expect(social(new URL("https://vm.tiktok.com/xyz"))).toBe("tiktok");
    expect(social(new URL("https://m.facebook.com/watch?v=1"))).toBe("facebook");
    expect(social(new URL("https://www.giallozafferano.it/"))).toBeNull();
  });
});

const PAGINA = `<html><head>
<meta property="og:description" content="Pasta veloce &amp; buona">
<script type="application/ld+json">{ rotto </script>
<script type="application/ld+json">
{"@context":"https://schema.org","@graph":[{"@type":"WebPage","name":"x"},{"@type":["Recipe","NewsArticle"],"name":"Pasta e ceci","recipeYield":["4","4 porzioni"],
"prepTime":"PT15M","cookTime":"PT1H5M","recipeIngredient":["250 g di pasta mista","1 lattina di ceci, scolati","sale q.b."],
"recipeInstructions":[{"@type":"HowToSection","name":"Il soffritto","itemListElement":[{"@type":"HowToStep","text":"Trita la cipolla."}]},{"@type":"HowToStep","text":"Aggiungi i ceci &amp; la pasta."}]}]}
</script></head><body><nav>Menu</nav><article><h1>Pasta e ceci</h1><p>Un classico.</p><ul><li>250 g di pasta</li></ul></article><footer>©</footer></body></html>`;

describe("pagina: dati strutturati e testo", () => {
  it("trova la ricetta JSON-LD anche dentro @graph, saltando i blocchi rotti", () => {
    const r = ricettaJsonLd(PAGINA);
    expect(r?.name).toBe("Pasta e ceci");
    const d = datiRicetta(r!);
    expect(d).toMatchObject({ porzioni: "4 / 4 porzioni", preparazioneMin: 15, cotturaMin: 65, ingredienti: ["250 g di pasta mista", "1 lattina di ceci, scolati", "sale q.b."] });
    expect(d.passaggi).toEqual(["Il soffritto:", "Trita la cipolla.", "Aggiungi i ceci & la pasta."]);
    expect(testoPerIA(d)).toContain("Tempi: preparazione 15 minuti, cottura 65 minuti");
  });

  it("legge durate ISO e istruzioni scritte come testo unico", () => {
    expect(minutiDaDurata("PT1H30M")).toBe(90);
    expect(minutiDaDurata("P1DT2H")).toBe(1560);
    expect(minutiDaDurata("30 minuti")).toBeNull();
    expect(passaggiJsonLd("Primo passo.<br>Secondo passo.")).toEqual(["Primo passo.", "Secondo passo."]);
  });

  it("senza dati strutturati usa il testo dell'articolo, senza menu né piè di pagina", () => {
    const t = testoPrincipale(PAGINA);
    expect(t).toContain("Pasta e ceci\nUn classico.");
    expect(t).toContain("- 250 g di pasta");
    expect(t).not.toContain("Menu");
    expect(t).not.toContain("©");
  });

  it("legge la descrizione dei metadati (la didascalia dei social)", () => {
    expect(metadati(PAGINA).descrizione).toBe("Pasta veloce & buona");
  });
});

describe("conversione senza IA (solo se l'IA non è disponibile)", () => {
  it("riconosce quantità, unità, nome e nota", () => {
    expect(rigaDaTesto("200 g di farina 00, setacciata")).toMatchObject({ quantita: 200, unita: "g", ingrediente: "farina 00", nota: "setacciata" });
    expect(rigaDaTesto("1,5 kg di patate")).toMatchObject({ quantita: 1500, unita: "g", ingrediente: "patate" });
    expect(rigaDaTesto("2 cucchiai di olio")).toMatchObject({ quantita: 2, unita: "cucchiaio", ingrediente: "olio" });
    expect(rigaDaTesto("½ l di latte")).toMatchObject({ quantita: 500, unita: "ml", ingrediente: "latte" });
    expect(rigaDaTesto("3 uova")).toMatchObject({ quantita: 3, unita: "pezzo", ingrediente: "uova" });
  });

  it("riconosce anche la quantità in fondo, come in molti siti", () => {
    expect(rigaDaTesto("Spaghetti 320 g")).toMatchObject({ quantita: 320, unita: "g", ingrediente: "spaghetti" });
    expect(rigaDaTesto("Tuorli (di uova medie) 6")).toMatchObject({ quantita: 6, unita: "pezzo", ingrediente: "tuorli", nota: "di uova medie" });
    expect(rigaDaTesto("Pepe nero q.b.")).toMatchObject({ quantitaTesto: "q.b.", ingrediente: "pepe nero" });
  });

  it("q.b. e righe non riconosciute restano a parole, da controllare", () => {
    expect(rigaDaTesto("Sale q.b.")).toMatchObject({ quantitaTesto: "q.b.", ingrediente: "sale" });
    expect(rigaDaTesto("Un ciuffo di prezzemolo")).toMatchObject({ quantitaTesto: "da controllare", ingrediente: "un ciuffo di prezzemolo" });
    expect(rigaDaTesto("basilico (facoltativo)")).toMatchObject({ facoltativo: true });
  });

  it("costruisce una ricetta completa da correggere in revisione", () => {
    const r = ricettaSenzaIA(datiRicetta(ricettaJsonLd(PAGINA)!));
    expect(r).toMatchObject({ titolo: "Pasta e ceci", porzioni: 4, tempoPreparazioneMin: 15, tempoCotturaMin: 65 });
    expect(r.ingredienti).toHaveLength(3);
  });
});
