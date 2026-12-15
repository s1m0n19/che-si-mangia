import { describe, expect, it } from "vitest";
import { dimensioniRidotte, problemiImmagini } from "./foto";

describe("Da foto o screenshot (fase 9)", () => {
  it("da 1 a 5 immagini JPEG, PNG o WebP, non troppo grandi", () => {
    expect(problemiImmagini([{ tipo: "image/jpeg", byte: 400_000 }])).toEqual([]);
    expect(problemiImmagini([])).toEqual(["Aggiungi almeno una foto o uno screenshot."]);
    expect(problemiImmagini(Array.from({ length: 6 }, () => ({ tipo: "image/jpeg", byte: 1 })))).toEqual(["Al massimo 5 immagini per ricetta."]);
    expect(problemiImmagini([{ tipo: "image/heic", byte: 1 }, { tipo: "image/png", byte: 2_000_000 }])).toEqual([
      "L'immagine 1 non è in un formato supportato (JPEG, PNG o WebP).",
      "L'immagine 2 è troppo grande.",
    ]);
    expect(problemiImmagini(Array.from({ length: 3 }, () => ({ tipo: "image/jpeg", byte: 1_400_000 })))).toEqual(["Le immagini insieme sono troppo grandi: togline una."]);
  });

  it("riduce il lato lungo a 1600 px senza ingrandire", () => {
    expect(dimensioniRidotte(4032, 3024)).toEqual({ larghezza: 1600, altezza: 1200 });
    expect(dimensioniRidotte(1170, 2532)).toEqual({ larghezza: 739, altezza: 1600 });
    expect(dimensioniRidotte(800, 600)).toEqual({ larghezza: 800, altezza: 600 });
  });
});
