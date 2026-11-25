# Fase 0 — Fondamenta

> **Avvio**: 2026-11-24 · **Riferimenti**: `ARCHITETTURA.md` §1, §9, §10 · `SPEC.md` v1.3
>
> Obiettivo: un'app Next.js pubblicata su Vercel, con database Neon, login Google limitato a un solo account, stile "caldo da ricettario", navigazione a 4 sezioni e guscio PWA. Nessuna funzionalità di ricette ancora.

## Prerequisiti (utente)

- [x] Cartella rinominata da `che-si-mangia?` a `che-si-mangia` (il `?` nel percorso rompe la build di Next.js)
- [x] Account Vercel
- [x] Account Neon
- [x] Account Google Cloud
- [x] Repository GitHub privato `che-si-mangia` su `s1m0n19` autorizzato (creazione dopo verifica locale)

Ambiente rilevato: Node 22, npm 10, git 2.50, GitHub CLI autenticata. Vercel CLI non installata (non necessaria).

Versioni fissate all'avvio (2026-11-24): Next.js 16.4.6 (Turbopack, Cache Components), React 19.3, Tailwind 4.3, shadcn/ui 4 (Base UI), Vitest 5.1, TypeScript 5, @types/node 22, Drizzle ORM 0.45 + drizzle-kit 0.31, @neondatabase/serverless 1.2, Better Auth 1.7.27.

## Passi

### A. Progetto locale (Claude)
1. `git init`, `.gitignore` (inclusi `.env*`, tranne `.env.example`)
2. Progetto Next.js: TypeScript, App Router, Tailwind, ESLint, cartella `src/`
3. Struttura dei moduli: `src/domain`, `src/data`, `src/ai`, `src/import`, `src/auth`, `src/export`, `src/app`
4. Stile: variabili di colore crema/terracotta (chiaro + scuro automatico), caratteri Fraunces + Source Sans 3, componenti di base (shadcn/ui)
5. Layout con navigazione Cucino · Ricette · Aggiungi · Impostazioni (barra in basso su telefono, laterale su tablet/PC), pagine segnaposto
6. PWA: manifest, icone provvisorie, service worker con guscio in cache
7. Vitest configurato, con un primo test di esempio su `src/domain`
8. `.env.example` con le variabili previste
9. Verifica: build, lint, test

### B. Database e login (Claude + utente)
1. Utente: crea il progetto Neon (o tramite integrazione Vercel) e un ramo `dev`; fornisce la stringa di connessione del ramo `dev` in `.env.local`
2. Claude: Drizzle configurato, schema iniziale con le tabelle di Better Auth, prima migrazione
3. Utente: in Google Cloud crea le credenziali OAuth (tipo "Applicazione web") con gli URI di reindirizzamento indicati da Claude
4. Claude: Better Auth con Google, controllo dell'indirizzo autorizzato (`ALLOWED_EMAIL`), pagina di accesso, protezione di tutte le pagine
5. Verifica in locale: accesso con l'account autorizzato riuscito, altro account rifiutato (CA-16)

### C. Pubblicazione (Claude + utente)
1. Claude: crea il repository privato e fa il primo push (mostrando prima i file caricati)
2. Utente: importa il repository in Vercel, collega Neon (ramo principale), imposta le variabili d'ambiente
3. Utente: aggiunge l'URI di reindirizzamento di produzione nelle credenziali Google
4. Verifica in produzione: accesso, installazione come app su Android/iPad, tema chiaro/scuro

## Criteri di completamento
- App online su un indirizzo Vercel, raggiungibile solo dopo il login con l'account autorizzato
- Navigazione a 4 sezioni con lo stile scelto, chiaro e scuro
- Installabile come app
- Build, lint e test verdi; anteprime automatiche attive su Vercel

## Stato
- [x] A (2026-11-24: build, lint, tipi e test verdi; verificato a schermo chiaro/scuro, telefono/tablet)
- B: [x] 1 database creato da Vercel (Neon, Francoforte) + ramo `dev` · [x] 2 schema Better Auth e migrazione `0000_auth` applicata al ramo `dev` · [x] 3 credenziali Google (progetto `che-si-mangia`, stato Test con il solo utente autorizzato) · [x] 4 codice pronto (proxy, /accesso, `validateUserInfo` + controllo alla creazione della sessione) · [x] 5 verifica CA-16 (2026-11-24: account autorizzato entra ed esce; con indirizzo diverso rifiuto senza sessione creata)
- C: [x] 1 repository privato `s1m0n19/che-si-mangia` creato e caricato · [x] 2 Vercel (https://che-si-mangia-nu.vercel.app, database collegato a Production e Development, migrazioni via `vercel-build`) · [x] 3 URI Google di produzione e `BETTER_AUTH_URL` · [x] 4 verifica in produzione (2026-11-25: accesso, installazione, tema chiaro/scuro) · [ ] 5 database per le anteprime (ramo Neon per ogni Preview)

Nota: il login non funziona nelle anteprime (Google non accetta URI di reindirizzamento con caratteri jolly); eventuale soluzione futura: plugin `oAuthProxy` di Better Auth.
