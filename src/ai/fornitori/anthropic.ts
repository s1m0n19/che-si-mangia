import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { modelloDi } from "../config";
import { ErroreIA, type Fornitore, type RichiestaFornitore, type RispostaFornitore } from "../tipi";

/** Modelli che accettano il ripiego lato server in caso di rifiuto. */
const CON_RIPIEGO = new Set(["claude-sonnet-5-5", "claude-opus-5-5"]);

// Tempo massimo per chiamata: la generazione più lunga osservata dura circa 1 minuto.
export function fornitoreAnthropic(
  client = new Anthropic({ timeout: 240_000, maxRetries: 1 }),
  modello = modelloDi("anthropic"),
): Fornitore {
  return {
    nome: "anthropic",
    modello,
    async chiama(r: RichiestaFornitore): Promise<RispostaFornitore> {
      const risposta = await client.beta.messages.create({
        model: modello,
        max_tokens: 16000,
        // Ripiego lato server se il modello rifiuta per i filtri di sicurezza;
        // il modello che ha risposto davvero è in `risposta.model`.
        ...(CON_RIPIEGO.has(modello) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
        system: r.istruzioni,
        messages: [
          {
            role: "user",
            content: r.immagini?.length
              ? [...r.immagini.map((i) => ({ type: "image" as const, source: { type: "base64" as const, media_type: i.tipo, data: i.base64 } })), { type: "text" as const, text: r.messaggio }]
              : r.messaggio,
          },
        ],
        output_config: { format: zodOutputFormat(r.schema), effort: r.ragionamento },
      });

      if (risposta.stop_reason === "refusal") {
        throw new ErroreIA("Il modello ha rifiutato la richiesta", "non_disponibile");
      }

      const testo = risposta.content
        .flatMap((blocco) => (blocco.type === "text" ? [blocco.text] : []))
        .join("");

      return {
        testo,
        modello: risposta.model,
        uso: {
          ingresso: risposta.usage.input_tokens,
          ingressoCache: risposta.usage.cache_read_input_tokens ?? 0,
          uscita: risposta.usage.output_tokens,
        },
      };
    },
  };
}
