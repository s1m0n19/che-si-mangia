# Prova IA — fase 1 (manuale)

> **Data** 2026-11-23 · **Riferimento**: `docs/progettazione/kit-prova-ia.md`, SPEC Q-02, decisioni D78 e D80

## Impostazione

- **Modelli confrontati**: Claude Sonnet 5.5 (claude.ai) e il modello di fascia media di ChatGPT.
- **Modalità**: prompt unico con le 8 richieste del kit, una alla volta ("modalità rapida", kit §6).
- **Criteri**: dosi e tempi corretti, fedeltà alla tradizione, tecnica e chiarezza dei passaggi.

## Esito

**Migliore: ChatGPT.**

### Motivazioni

| Criterio | Esito |
|---|---|
| ⚠️ Errori gravi | **Nessuno** per entrambi i modelli: nessun errore concettuale grave |
| Dosi e tempi corretti | Nessuna differenza rilevante segnalata |
| Fedeltà alla tradizione | Nessuna differenza rilevante segnalata |
| **Tecnica e chiarezza dei passaggi** | **ChatGPT decisamente migliore** |
| Creatività / fantasia *(osservazione aggiuntiva, non prevista dalla griglia)* | **ChatGPT migliore** |

In base alla regola del kit (§5): nessun modello è scartato per errori gravi; con dosi e tradizione alla pari, il criterio decisivo è la **tecnica**, dove ChatGPT è risultato nettamente superiore.

La **creatività** non era un criterio della griglia, ma è rilevante per l'app: incide direttamente su "Proponimi qualcosa di nuovo" e sulle varianti (SPEC §6.4).

### Indicazioni per la conferma via API (fase 0b)
- Verificare che la superiorità **tecnica** si mantenga con le istruzioni di sistema dell'app e con la richiesta di risposte in JSON strutturato.
- Valutare la **creatività** sulle idee (3–4 proposte) e sulle varianti.
- Aggiungere i test di **strutturazione** (testi del quaderno, pagine web, unità americane), non coperti dalla prova manuale.

## Conseguenze

- **OpenAI** diventa il fornitore IA di riferimento [D80].
- La scelta va **confermata via API** all'inizio dello sviluppo (fase 0b), con le istruzioni reali dell'app e i test di strutturazione (ARCHITETTURA §8).
- Fino alla conferma, Claude resta l'alternativa: l'adattatore `ai/` mantiene due implementazioni intercambiabili.
- Q-02 resta aperta finché non arriva la conferma via API.

## Limiti della prova

- Le app di chat hanno istruzioni e impostazioni proprie, diverse dall'uso via API.
- Prova a conversazione unica: lieve rischio di influenza tra una richiesta e l'altra.
