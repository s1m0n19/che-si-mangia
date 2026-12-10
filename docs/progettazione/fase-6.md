# Fase 6 — Generazione, idee recenti, varianti, consumo IA

> **Progettata**: 2026-12-03 · **Riferimenti**: SPEC §6.4 (RF-30…36), §6.7 (RF-61), §13, CA-10, CA-11, CA-14 · ARCHITETTURA §3.3 (`settings`, `ai_idea`), §4.3 · D13, D22, D25, D26, D35, D36, D44, D53, D56, D59, D69, D93
>
> Obiettivo: l'IA che propone. Da "Cosa cucino?" si chiedono 3–4 idee coerenti con ingredienti, filtri, base fissa e stile di cucina; scegliendone una si ottiene la ricetta completa, da cucinare subito o salvare. Le idee non salvate restano 7 giorni in "Idee recenti". Da ogni ricetta si chiede una variante. In Impostazioni: stile di cucina, tetto di spesa e consumo del mese.

## Scelte di impostazione (2026-12-03)

| Tema | Scelta |
|---|---|
| Interfaccia | **Prima un mockup**: idee proposte, ricetta generata, "Idee recenti", richiesta di variante, pagina "Stile di cucina e IA" |
| Cucinare una ricetta generata | **Sì, senza salvarla**: la modalità cucina funziona sulla ricetta generata, con spunte e persone solo su quel dispositivo (niente "In corso oggi"); resta in "Idee recenti" e si può salvare dopo |
| Richiesta libera | **Sì, campo facoltativo** sopra "Proponimi qualcosa di nuovo" ("qualcosa di leggero per stasera"); si possono chiedere idee anche senza ingredienti |
| Tetto di spesa | **Modificabile in Impostazioni**, nella pagina "Stile di cucina e IA" insieme al consumo |

Scelte tecniche (Claude):
- tabella `settings` a riga unica (stile di cucina, tetto in euro; ARCHITETTURA §3.3); il controllo del tetto legge il valore da lì, con 3 € come predefinito;
- tabella `ai_idea` (ARCHITETTURA §3.3): una riga per ogni richiesta di idee, con i parametri, le idee e le ricette generate a partire da esse; dopo 7 giorni si cancella; le ricette salvate escono da "Idee recenti" [D56];
- contesto per l'IA: base fissa, stile di cucina, ingredienti e filtri della ricerca in corso, restrizioni, richiesta libera [D35]; mai dati personali [RNF-16];
- "Altre idee" ripete la richiesta chiedendo di evitare le idee già proposte [D69];
- la ricetta generata e la variante restituiscono anche la **classificazione** degli ingredienti, come la strutturazione: così la revisione mostra lo stesso riepilogo "Ingredienti nuovi" [D95];
- **variante**: dalla pagina ricetta, richiesta a parole con suggerimenti rapidi ("vegetariana", "per 8", "senza glutine", "con quello che ho"); il risultato apre la revisione in modalità modifica con la sintesi delle modifiche, poi "Aggiorna questa" o "Salva come nuova" [RF-14, RF-34, CA-11];
- tutte le chiamate passano dal controllo del tetto; con il tetto raggiunto i pulsanti IA si spengono con il messaggio e la data di riapertura [CA-14].

## Passi

### 1. Mockup (Claude → approvazione utente)
- Telefono e tablet: idee proposte (con "Altre idee"), ricetta generata (cucina subito, salva, torna alle idee), "Idee recenti", richiesta di variante, "Stile di cucina e IA" con consumo e tetto.

### 2. Impostazioni IA (Claude)
- Tabella `settings`; pagina "Stile di cucina e IA": stile di cucina, tetto, consumo del mese (per compito) e dei mesi precedenti; tetto letto dalle impostazioni.

### 3. Idee (Claude)
- Tabella `ai_idea`; `proponiIdee` con contesto, ingredienti, filtri e richiesta libera; blocco "Proponimi qualcosa di nuovo" attivo in "Cosa cucino?"; "Altre idee"; "Idee recenti" per 7 giorni [CA-10].

### 4. Ricetta generata (Claude)
- `generaRicetta` con classificazione; pagina della ricetta generata; modalità cucina senza salvare; "Salva" → revisione precompilata con riepilogo degli ingredienti nuovi.

### 5. Varianti (Claude)
- "Chiedi una variante" dalla pagina ricetta → `creaVariante` → revisione in modalità modifica con la sintesi delle modifiche [CA-11].

### 6. Verifica e pubblicazione (Claude + utente)
- Test automatici; prove reali in sviluppo (pochi centesimi, chieste prima); controllo a schermo; collaudo dell'utente; pubblicazione.

## Criteri di completamento
- CA-10: 3–4 idee coerenti con ingredienti, filtri, base fissa e stile; ricetta completa dall'idea scelta; "Idee recenti" per 7 giorni
- CA-11: variante salvata come nuova con riferimento all'originale, originale invariato
- CA-14 completo: avviso all'80% e blocco al 100% su tutte le funzioni IA; tetto modificabile; il resto dell'app continua a funzionare
- Build, lint e test verdi; pubblicato in produzione

## Stato
- [x] 1 (mockup approvato il 2026-12-08: tavole "Fase 6 · Generazione, idee recenti, varianti"; D97–D99) · [x] 2 · [x] 3 (prova reale riuscita il 2026-12-09) · [x] 4 (prova reale riuscita il 2026-12-10) · [x] 5 (prova reale riuscita il 2026-12-10) · [x] 6 (collaudo riuscito il 2026-12-10)
