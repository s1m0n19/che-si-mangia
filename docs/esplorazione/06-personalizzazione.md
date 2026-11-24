# Fase 6 — Personalizzazione

> Stato: **consolidata** (confermata il 2026-11-22)

## 1. Decisioni confermate

- **Vincoli alimentari permanenti**: nessuno.
- **Restrizioni al momento (pensate per gli ospiti)**, usabili come filtro sull'archivio e come richiesta all'IA:
  - senza glutine / senza lattosio;
  - allergeni principali (riferimento: 14 allergeni dell'etichettatura UE);
  - vegetariano / vegano.
- **Determinazione "senza X"**: derivata dalle **proprietà degli ingredienti**; una ricetta è "senza X" se nessun ingrediente contiene X.
  - Le proprietà sono registrate **per variante**, con valore predefinito ereditato dalla famiglia (es. "pasta di riso" ∈ pasta ma senza glutine).
  - Per gli ingredienti nuovi le proprietà sono **proposte dall'IA in strutturazione** e confermate in revisione (coerente con D23).
- **Contesto automatico per l'IA**: base fissa + restrizioni attive + **testo libero sullo stile di cucina** scritto dall'utente.
- **Dettaglio delle ricette generate**: preciso (dosi esatte, tempi, passaggi dettagliati), perché le ricette si seguono alla lettera.
- **Tempo nei feriali**: molto variabile; il filtro tempo non ha valore predefinito.
- **Base fissa**: lista in impostazioni + "stasera manca…" segnabile al volo durante la ricerca, senza modificare la lista.
- **Abitudini**: solo priorità agli ingredienti usati più spesso nell'autocompletamento.

## 2. Proposte scartate

| Proposta | Motivo |
|----------|--------|
| Preferiti passati all'IA come esempi | Non selezionato |
| Tag manuali per le restrizioni | Inaffidabili |
| Restrizioni gestite solo dall'IA | Serve anche il filtro sull'archivio |
| Base fissa sempre visibile nella ricerca | Affolla la schermata più usata |
| Suggerimenti personalizzati dalle abitudini | Complessità non giustificata |

## 3. Questioni aperte e implicazioni

- **Avviso di sicurezza**: con allergie vere i risultati sono indicativi (contaminazioni, ingredienti nascosti in prodotti confezionati come dado, salsa di soia, salumi). L'interfaccia deve dichiararlo chiaramente.
- **Elenco iniziale delle proprietà** per famiglie/varianti: da costruire insieme all'elenco iniziale delle famiglie.

## 4. Nuove idee emerse

- **Ricerca "per ospiti"**: ingredienti disponibili + numero di persone + restrizioni ("cosa preparo per 6, uno celiaco, con quello che ho?"). Già possibile con le decisioni prese; da valorizzare nell'interfaccia.
