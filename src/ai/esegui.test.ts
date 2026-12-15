import { describe, expect, it } from "vitest";
import { z } from "zod";
import { calcolaCosto } from "./costo";
import { controllaRisposta, eseguiCompito, type Esecuzione } from "./esegui";
import { ErroreIA, type Fornitore, type RegistrazioneUso, type RispostaFornitore } from "./tipi";

const Schema = z.strictObject({ nome: z.string() });
const nonVuoto = (d: { nome: string }) => (d.nome.trim() ? [] : ["nome vuoto"]);

/** Fornitore simulato: restituisce le risposte nell'ordine dato e ricorda i messaggi ricevuti. */
function simulato(risposte: (string | Error)[]) {
  const messaggi: string[] = [];
  const immagini: number[] = [];
  const fornitore: Fornitore = {
    nome: "openai",
    modello: "gpt-6.2-sol",
    async chiama(r): Promise<RispostaFornitore> {
      messaggi.push(r.messaggio);
      immagini.push(r.immagini?.length ?? 0);
      const prossima = risposte.shift();
      if (prossima instanceof Error) throw prossima;
      return { testo: prossima ?? "", modello: "gpt-6.2-sol", uso: { ingresso: 1000, ingressoCache: 0, uscita: 500 } };
    },
  };
  return { fornitore, messaggi, immagini };
}

function esecuzione(fornitore: Fornitore, registro: RegistrazioneUso[]): Esecuzione<{ nome: string }> {
  return {
    fornitore,
    compito: "strutturaRicetta",
    istruzioni: "istruzioni",
    messaggio: "testo della ricetta",
    schema: Schema,
    problemi: nonVuoto,
    ragionamento: "medium",
    registra: async (r) => void registro.push(r),
  };
}

describe("calcolaCosto", () => {
  it("somma ingresso, cache e uscita ai prezzi per milione", () => {
    const prezzi = { ingresso: 2, ingressoCache: 0.1, uscita: 10 };
    expect(calcolaCosto({ ingresso: 1_000_000, ingressoCache: 1_000_000, uscita: 100_000 }, prezzi)).toBeCloseTo(3.1);
    expect(calcolaCosto({ ingresso: 1, ingressoCache: 0, uscita: 0 }, undefined)).toBeNaN();
  });
});

describe("controllaRisposta", () => {
  it("distingue JSON non valido, forma sbagliata e regole violate", () => {
    expect(controllaRisposta("{", Schema, nonVuoto).problemi).toEqual(["la risposta non è JSON valido"]);
    expect(controllaRisposta('{"nome": 3}', Schema, nonVuoto).problemi[0]).toMatch(/^nome:/);
    expect(controllaRisposta('{"nome": " "}', Schema, nonVuoto).problemi).toEqual(["nome vuoto"]);
    expect(controllaRisposta('{"nome": "ok"}', Schema, nonVuoto)).toEqual({ dati: { nome: "ok" }, problemi: [] });
  });
});

describe("eseguiCompito", () => {
  it("restituisce la prima risposta valida e la registra", async () => {
    const { fornitore } = simulato(['{"nome":"Carbonara"}']);
    const registro: RegistrazioneUso[] = [];
    const r = await eseguiCompito(esecuzione(fornitore, registro));
    expect(r).toMatchObject({ dati: { nome: "Carbonara" }, tentativi: 1 });
    expect(r.costoUsd).toBeCloseTo(0.007);
    expect(registro.map((x) => x.esito)).toEqual(["ok"]);
  });

  it("ritenta una volta comunicando i problemi, poi riesce", async () => {
    const { fornitore, messaggi } = simulato(['{"nome":""}', '{"nome":"Carbonara"}']);
    const registro: RegistrazioneUso[] = [];
    const r = await eseguiCompito(esecuzione(fornitore, registro));
    expect(r.tentativi).toBe(2);
    expect(messaggi[1]).toContain("- nome vuoto");
    expect(registro.map((x) => [x.tentativo, x.esito])).toEqual([[1, "non_valida"], [2, "ok"]]);
  });

  it("le immagini allegate arrivano al fornitore anche nel secondo tentativo (fase 9)", async () => {
    const { fornitore, immagini } = simulato(['{"nome":""}', '{"nome":"Carbonara"}']);
    const foto = [{ tipo: "image/jpeg" as const, base64: "AAAA" }, { tipo: "image/png" as const, base64: "BBBB" }];
    await eseguiCompito({ ...esecuzione(fornitore, []), immagini: foto });
    expect(immagini).toEqual([2, 2]);
  });

  it("dopo due risposte non valide si ferma con un errore chiaro", async () => {
    const { fornitore } = simulato(["non json", '{"nome":""}']);
    const errore = await eseguiCompito(esecuzione(fornitore, [])).catch((e) => e);
    expect(errore).toBeInstanceOf(ErroreIA);
    expect(errore).toMatchObject({ motivo: "risposta_non_valida", problemi: ["nome vuoto"] });
  });

  it("se il servizio non risponde segnala indisponibilità senza ritentare", async () => {
    const { fornitore, messaggi } = simulato([new Error("timeout")]);
    const registro: RegistrazioneUso[] = [];
    const errore = await eseguiCompito(esecuzione(fornitore, registro)).catch((e) => e);
    expect(errore).toMatchObject({ motivo: "non_disponibile" });
    expect(messaggi).toHaveLength(1);
    expect(registro.map((x) => x.esito)).toEqual(["errore"]);
  });
});
