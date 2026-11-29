# Fase 0c — Elenco iniziale degli ingredienti

> **Avvio**: 2026-11-29 · **Riferimenti**: SPEC §8.3, §11.6 · ARCHITETTURA §3.2, §4.3 · D23, D34, D38, D55, D64, D69, D86, D87, D88
>
> Obiettivo: un elenco di circa 400 varianti di ingredienti (famiglie, varianti, proprietà, sinonimi) generato una volta dall'IA, controllato da Claude, rivisto dall'utente e caricato nel database, in sviluppo e in produzione. È la base di autocompletamento, ricerca, restrizioni ed esclusioni. L'interfaccia di gestione degli ingredienti nell'app arriva nella fase 2.

## Scelte di impostazione (2026-11-29)

| Tema | Scelta |
|---|---|
| Ampiezza | **Circa 400 varianti** (~150 famiglie) |
| Copertura | Cucina di casa italiana **più gli ingredienti stranieri ormai comuni** |
| Revisione | **Pagina privata su claude.ai**, per categoria; le modifiche si salvano e Claude le importa |
| Controllo preliminare | **Sì**: Claude segnala doppioni, famiglie incoerenti e proprietà dubbie, evidenziati nella pagina |
| Fornitore IA | Il predefinito, OpenAI `gpt-6.2-sol` [D88] |

Scelte tecniche (Claude):
- generazione **per categoria** (una richiesta ciascuna), non in un'unica richiesta;
- ogni famiglia ha anche una **variante generica** con lo stesso nome (le righe delle ricette puntano sempre a una variante);
- le varianti indicano una proprietà **solo se diversa** da quella della famiglia (null = eredita) [D34];
- sinonimi: forme singolari/plurali e nomi alternativi diffusi [D69]; nessun sinonimo può appartenere a due ingredienti diversi;
- la **categoria** si registra sulla famiglia (utile per revisione, autocompletamento e futura gestione);
- l'elenco rivisto entra nel database come **migrazione di dati** versionata: così arriva in produzione con la normale pubblicazione, senza passaggi manuali.

## Passi

### 1. Tabelle degli ingredienti (Claude)
- Schema Drizzle e migrazione per `ingredient_family` (con categoria), `ingredient_variant`, `ingredient_synonym` (ARCHITETTURA §3.2), con vincoli: nomi unici, sinonimo legato a una variante *oppure* a una famiglia.

### 2. Compito IA `generaElencoIngredienti` (Claude)
- Schema della risposta in `domain/`, regole di controllo (doppioni, sinonimi in conflitto, proprietà coerenti) con test, istruzioni di sistema con i criteri di classificazione già approvati (D86–D87).

### 3. Categorie e quantità (Claude)

| Categoria | Varianti (circa) |
|---|---|
| Verdure e ortaggi | 70 |
| Frutta | 35 |
| Erbe aromatiche e spezie | 40 |
| Carne e salumi | 45 |
| Pesce, molluschi e crostacei | 30 |
| Latte, latticini e uova | 15 |
| Formaggi | 25 |
| Cereali, farine e amidi | 25 |
| Pasta, riso e pane | 35 |
| Legumi | 12 |
| Frutta secca e semi | 15 |
| Oli, grassi, aceti e condimenti | 25 |
| Conserve, sottoli e sottaceti | 15 |
| Dolci e pasticceria | 25 |
| Vini e alcolici da cucina | 8 |
| Dal mondo | 15 |

### 4. Generazione (Claude) — fatto il 2026-11-29
- 16/16 categorie al primo tentativo: 211 famiglie, 447 varianti, 0,52 $ (`scripts/elenco-ingredienti/genera.ts`).
- Script che genera le 16 categorie, controlla ogni risposta e salva l'elenco grezzo. Costo stimato: **meno di 1 $**.

### 5. Controllo preliminare (Claude) — fatto il 2026-11-29
- Controlli automatici: nessun doppione né nome conteso. Lettura di Claude: 21 segnalazioni su 18 famiglie (lacune importanti: funghi, brodo e dado, lievito di birra, carne macinata mista, paste pronte; incoerenza formaggio/formaggi; ricotta segnata carne/pesce; scelte prudenti sul lattosio dei salumi da confermare).
- Controlli automatici: doppioni (anche tra categorie e tra nomi e sinonimi), forme normalizzate, famiglie senza variante generica.
- Lettura di Claude: proprietà secondo D86–D87, famiglie incoerenti, lacune evidenti. Ogni dubbio diventa una segnalazione visibile nella pagina.

### 6. Revisione (utente)
- Pagina: https://claude.ai/artifact/KpoaNV3HJkVv2yMuajQt8S (modifiche nel database della pagina, raccolta `revisione`, un documento per categoria).
- Pagina privata su claude.ai: per ogni categoria le famiglie con varianti, proprietà e sinonimi; si può correggere, eliminare, aggiungere e segnare la categoria come rivista. Le segnalazioni di Claude sono evidenziate.

### 7. Importazione (Claude) — fatto il 2026-11-29
- Revisione dell'utente su 5 categorie, più le sue indicazioni (salumi e pangrattato senza lattosio, tranne prosciutto cotto e affettati di pollo e tacchino) e la correzione degli altri errori segnalati: `scripts/elenco-ingredienti/correzioni.ts`.
- Elenco finale versionato in `scripts/elenco-ingredienti/elenco-finale.json`: **237 famiglie, 485 varianti, 731 sinonimi**, nessun problema ai controlli. Migrazione di dati `0003_elenco_ingredienti`, applicata al ramo `dev`.
- Regole di classificazione decise in revisione portate anche nelle istruzioni della strutturazione [D90].
- Lettura delle revisioni, controllo finale con le stesse regole, migrazione di dati con l'elenco; applicazione al ramo `dev`, poi in produzione con la pubblicazione.

### 8. Chiusura (Claude + utente) — fatto il 2026-11-29
- Decisioni D89–D90; SPEC, ARCHITETTURA, CLAUDE.md aggiornati.
- Decisioni nel registro, documenti aggiornati, push.

## Criteri di completamento
- Tabelle degli ingredienti con l'elenco rivisto, in sviluppo e in produzione
- Nessun doppione, nessun sinonimo conteso, proprietà coerenti con D34, D86, D87
- Build, lint e test verdi

## Stato
- [x] 1 · [x] 2 · [x] 3 · [x] 4 · [x] 5 · [x] 6 · [x] 7 · [x] 8 — **fase 0c completata il 2026-11-29** (in produzione con la pubblicazione)
