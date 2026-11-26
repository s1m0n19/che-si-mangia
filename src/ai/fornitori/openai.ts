import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { MODELLI } from "../config";
import type { Fornitore, RichiestaFornitore, RispostaFornitore } from "../tipi";

const modello = MODELLI.openai.modello;

// Tempo massimo per chiamata: la generazione più lunga osservata dura circa 2 minuti.
export function fornitoreOpenAI(client = new OpenAI({ timeout: 240_000, maxRetries: 1 })): Fornitore {
  return {
    nome: "openai",
    modello,
    async chiama(r: RichiestaFornitore): Promise<RispostaFornitore> {
      const risposta = await client.responses.create({
        model: modello,
        instructions: r.istruzioni,
        input: r.messaggio,
        reasoning: { effort: r.ragionamento },
        text: { format: zodTextFormat(r.schema, r.nomeSchema) },
        max_output_tokens: 32000, // comprende i token di ragionamento
        store: false,
      });

      const usage = risposta.usage;
      const cache = usage?.input_tokens_details?.cached_tokens ?? 0;
      return {
        // Se la risposta è incompleta il testo non sarà JSON valido e scatterà il ritentativo.
        testo: risposta.output_text,
        modello: risposta.model,
        uso: {
          ingresso: (usage?.input_tokens ?? 0) - cache,
          ingressoCache: cache,
          uscita: usage?.output_tokens ?? 0,
        },
      };
    },
  };
}
