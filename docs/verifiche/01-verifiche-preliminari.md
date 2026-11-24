# Verifiche preliminari

> Stato: **completate** (2026-11-23) · Riferimento: SPEC.md §19 (Q-02, Q-03, Q-04, Q-05) e §20 passo 1
>
> Prezzi e limiti cambiano spesso: vanno ricontrollati sulle pagine ufficiali al momento dell'attivazione.

## 1. Costi IA

### Ipotesi di consumo per operazione
Token stimati, compreso il ragionamento del modello (fatturato come output).

| Operazione | Input | Output |
|---|---|---|
| Strutturare una ricetta (testo o pagina) | ~3.000 | ~1.500 |
| 3–4 idee brevi | ~1.000 | ~500 |
| Ricetta completa | ~1.500 | ~2.000 |
| Variante | ~2.500 | ~2.000 |
| Elenco iniziale ingredienti (una tantum) | ~2.000 | ~30.000 |

### Costo per operazione (riferimento: prezzi ufficiali Claude, novembre 2026)

| Modello | Prezzo per 1M token (in / out) | Strutturare | 3–4 idee | Ricetta | Variante |
|---|---|---|---|---|---|
| Haiku 5.5 | $0,10 / $0,50 | ~$0,001 | ~$0,0004 | ~$0,001 | ~$0,001 |
| Sonnet 5.5 | $2 / $10 | ~$0,02 | ~$0,007 | ~$0,02 | ~$0,025 |
| Opus 5.5 | $4 / $20 | ~$0,04 | ~$0,014 | ~$0,05 | ~$0,05 |

### Stima mensile
Mese tipo: 10 strutturazioni, 20 richieste di idee, 10 ricette generate, 5 varianti. Primo mese: 50 strutturazioni (caricamento iniziale).

| Modello | Mese tipo | Primo mese | Elenco iniziale |
|---|---|---|---|
| Haiku 5.5 | ~$0,04 | ~$0,09 | ~$0,02 |
| Sonnet 5.5 | ~$0,70 | ~$1,75 | ~$0,30 |
| Opus 5.5 | ~$1,40 | ~$3,50 | ~$0,60 |

### Conclusioni
- Tutti i livelli di modello stanno nel budget di 0–5 €/mese: **la scelta può basarsi sulla qualità**, non sul costo.
- Le ricette vanno seguite alla lettera, quindi meglio non scegliere il modello più economico per risparmiare pochi centesimi.
- Partire con **un solo modello** per tutti i compiti. Fornitore e modello si scelgono in progettazione tecnica, con una prova su ricette reali.
- **Tetto di spesa deciso: 3 €/mese** [D59].

## 2. Hosting e database (piani gratuiti)

L'archivio è piccolo: 500 ricette occupano pochi MB, quindi i limiti di spazio non contano. La ricerca per ingredienti può girare nel browser, riducendo il carico sul database (scelta per la progettazione tecnica).

### Hosting app + funzioni lato server
| Servizio | Gratuito | Al superamento dei limiti |
|---|---|---|
| Vercel Hobby | Uso personale non commerciale | Funzione sospesa per 30 giorni, nessun addebito |
| Netlify Free | 300 crediti/mese | Progetto in pausa fino al mese successivo |
| Cloudflare Workers/Pages | Nessuna pausa | Richieste rifiutate fino al giorno dopo |

### Database
| Servizio | Gratuito | Inattività / note |
|---|---|---|
| Supabase | 0,5 GB, 2 progetti, login incluso | Pausa dopo 1 settimana di bassa attività, ripristino manuale |
| **Neon** | 1 GB per progetto, 100 progetti | Il calcolo si sospende dopo 5 minuti e **riparte da solo** alla richiesta successiva |
| Turso | ~5 GB, 100 database (fonti discordanti) | Nessuna pausa segnalata |
| Cloudflare D1 | 500 MB per database | Nessuna pausa; limiti giornalieri rigidi dal 1/9/2026 |
| Firebase Firestore | 1 GiB, 50k letture/giorno, login incluso | Nessuna pausa; funzioni lato server probabilmente a pagamento (da verificare) |
| Appwrite | 2 progetti | Pausa dopo 7 giorni, cancellazione dopo 90 giorni di pausa → **scartato** |

### Combinazioni valutate
| | Combinazione | Esito |
|---|---|---|
| **D** | **Vercel + Neon + libreria di login (Google)** | **Scelta** [D60] |
| A | Vercel + Supabase | Alternativa: login già pronto, ma pausa settimanale |
| E | Vercel + Turso + libreria di login | Alternativa: SQLite meno diffuso |
| B | Tutto su Cloudflare | Stack meno diffuso, limiti giornalieri rigidi |
| C | Vercel + Firebase | Database non relazionale, due fornitori |

**Da verificare all'attivazione:** limiti aggiornati di Vercel Hobby e Neon Free; tempo di risveglio di Neon percepito nell'uso reale; scelta della libreria di login.

## 3. Schermo sempre acceso (Screen Wake Lock API)

- Supportata da Chrome, Edge, Firefox e Safari.
- iOS/iPadOS: funziona in Safari; nelle **app installate sulla schermata Home solo da iOS/iPadOS 18.4**.
- Il blocco si perde cambiando scheda o app: l'app deve richiederlo di nuovo quando torna visibile.

**Dispositivi dell'utente**: Android (telefono/tablet), PC/Mac, iPad.
- Android e PC/Mac: supporto pieno.
- iPad: serve **iPadOS 18.4+** se l'app è installata sulla schermata Home [D61].

## Fonti

- Prezzi modelli Claude: documentazione ufficiale Anthropic (tabella modelli, aggiornata a novembre 2026)
- [Supabase – Project pausing](https://supabase.com/docs/guides/platform/free-project-pausing) · [Supabase – Pricing](https://www.supabase.com/pricing)
- [Vercel – Hobby plan](https://vercel.com/docs/plans/hobby) · [Vercel – Fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines)
- [Neon – Free plan limits](https://neon.com/faqs/free-plan-limits-and-quotas) · [Neon – Plans](https://neon.com/docs/introduction/limits) · [Neon – Pricing](https://neon.com/pricing)
- [Turso – Pricing](https://turso.tech/pricing) · [Turso free tier tracker](https://agentdeals.dev/vendor/turso)
- [Cloudflare D1 – Limits](https://developers.cloudflare.com/d1/platform/limits) · [D1 free tier limit enforcement](https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/) · [Workers pricing](https://developers.cloudflare.com/workers/about/pricing)
- [Firebase – Pricing](https://firebase.google.com/pricing)
- [Netlify – Pricing](https://netlify.com/pricing) · [Netlify – Credit-based plans](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/)
- [Appwrite – Free plan](https://appwrite.io/docs/advanced/billing/free) · [Appwrite changelog 2026-06-29](https://appwrite.io/changelog/entry/2026-06-29)
- [Can I use – Screen Wake Lock](https://caniuse.com/wake-lock) · [MDN – Screen Wake Lock API](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API) · [iOS PWA compatibility (firt.dev)](https://firt.dev/notes/pwa-ios/) · [WebKit bug 254545](https://bugs.webkit.org/show_bug.cgi?id=254545)
