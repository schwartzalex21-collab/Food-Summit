# Familia FoodBiz – concept de redesign

Concept neoficial de redesign pentru **Food Intel Forum**, **Bucharest Food Summit**, **Timișoara Food Summit** și **FoodBiz**, construit din conținutul public al site-urilor actuale: design nou, SEO și GEO, formulare de vânzare și un asistent AI.

| Ce | Unde |
|---|---|
| Pagina de prezentare | `/` |
| Food Intel Forum (9 pagini) | `/foodintelforum/` |
| Bucharest Food Summit (9 pagini) | `/bucharestfoodsummit/` |
| Timișoara Food Summit (9 pagini) | `/timisoarafoodsummit/` |
| Versiunea în engleză (acasă și înscriere) | `/<eveniment>/en/` |
| FoodBiz (homepage, articol, evenimente) | `/foodbiz/` |
| Plan SEO + GEO pe 90 de zile | `/plan-seo-geo/` |
| Pipeline demonstrativ de lead-uri | `/pipeline/` |

## Pornire pe laptop

Ai nevoie de [Node.js](https://nodejs.org) 20 sau mai nou.

```bash
npm install
```

```bash
npm run dev
```

Apoi deschide <http://localhost:3000>. Comanda generează site-ul în `public/` și pornește un server local. Totul merge și fără internet, inclusiv asistentul.

## Publicare: GitHub + Vercel

1. Codul este pe GitHub, în depozitul public `Food-Summit`. Modificările se urcă din GitHub Desktop: scrii un titlu scurt, apeși **Commit to main**, apoi **Push origin**.
2. Pe [vercel.com](https://vercel.com): **Add New → Project**, alege depozitul și apasă **Deploy**. Setările sunt deja în `vercel.json` (comanda de build, folderul `public`, antetele).
3. Asistentul merge din prima, în modul local. Varianta cu Claude e opțională; vezi mai jos.

Ca să le dai acces celor din companie: trimite-le linkul Vercel și linkul depozitului. Dacă vrei să poată și modifica, invită-i din **Settings → Collaborators**.

> **Demo-ul nu este indexat de Google.** `vercel.json` trimite antetul `X-Robots-Tag: noindex`, iar `robots.txt` din rădăcină blochează crawlerele. Site-urile oficiale rămân singura sursă pentru motoarele de căutare. Fișierele `robots.txt`, `sitemap.xml` și `llms.txt` din folderul fiecărui site sunt versiunile pentru producție.

## Asistentul evenimentului

Implicit, asistentul rulează **local, în browser**, fără model de limbaj și fără internet:

- `static/js/assistant-engine.js` recunoaște intenția întrebării (program pe zile, speakeri, tarife, reduceri, înscriere, sponsori, locație și altele) și răspunde numai din `knowledge.json`, generat din aceleași date ca paginile.
- Înțelege „prima zi”, „ziua 2”, zile ale săptămânii și date, nume cu greșeli de tastare, întrebări fără diacritice, întrebări în engleză și continuări de tipul „și vineri?” sau „dar pentru 5?”.
- Când nu are răspunsul, spune asta și propune întrebări la care poate răspunde. Nu inventează.

Testele:

```bash
npm test
```

Rulează 1.137 de întrebări pe cele trei evenimente și verifică intenția și conținutul (ziua corectă, numele, totalurile calculate separat). Lista e în `scripts/test-assistant.mjs`; o întrebare nouă se adaugă pe un rând.

**Limita lui:** e un motor de reguli, nu un model. Acoperă bine întrebările despre eveniment, dar o formulare neobișnuită poate primi răspunsul general. Pentru conversație liberă există varianta cu Claude: `api/chat.js`. Se activează cu `ASSISTANT_MODE=claude` și `ANTHROPIC_API_KEY` în variabilele de mediu din Vercel; motorul local rămâne rezervă. Varianta cu Claude nu a fost testată aici.

## Cum e organizat

```
data/events.mjs      datele editoriale: ediții, tarife, reduceri, echipă, texte
data/raw/*.json      conținut extras automat de pe site-urile actuale
data/author.mjs      numele tău, pentru pagina de prezentare
src/                 șabloanele paginilor (prezentare, eveniment, FoodBiz, studio, plan, marketing social)
static/              CSS, JavaScript, fonturi, imagini optimizate
static/marketing/    postările (JPG) și reel-urile (MP4) generate pentru /marketing/
static/pitch/        filmul din deschidere, capturile înainte/după și filmul de rezervă
static/js/assistant-engine.js   motorul local al asistentului
api/chat.js          varianta opțională cu Claude (funcție Vercel)
scripts/             extragerea conținutului, optimizarea imaginilor, imaginile de share
build.mjs            generează tot site-ul în public/
serve.mjs            serverul local
```

### Schimbări frecvente

- **Promisiunea din hero, fotografiile care se succed, profilurile „Sunt…” și textele în engleză:** `data/extra.mjs`. Pentru fiecare eveniment sunt trei variante de promisiune; prima din listă e cea afișată.

- **Se anunță data unei ediții 2027:** în `data/events.mjs`, completează `next.when`, `next.start` și `next.end` (format `2027-05-12`). Se actualizează paginile, datele structurate, `llms.txt` și asistentul.
- **Numele tău pe prezentare:** `data/author.mjs`.
- **Tarife, reduceri, echipă, texte:** `data/events.mjs`.
- **Niveluri de sponsorizare:** `SPONSOR_TIERS` din `data/events.mjs`. Beneficiile de acolo sunt o propunere.

După orice modificare: `npm run build`.

### Prezentarea (`/`) și instrumentele (`/studio/`)

Prima pagină e prezentarea pentru interviu (`src/pitch.mjs`); vechea pagină de prezentare e la `/detalii/`. Instrumentele `/studio/speaker/` și `/studio/oferta/` rulează în browser și apar și în prezentare. Filmul din deschidere, capturile înainte/după și filmul de rezervă se refac cu serverul local pornit:

```bash
node scripts/render-pitch.mjs && node scripts/render-pitch.mjs video && npm run build
```

### Postările sociale (`/marketing/`)

Șabloanele sunt în `src/social.mjs` și `static/css/social.css` și folosesc aceleași date ca site-urile. Imaginile și reel-urile se regenerează cu Google Chrome și ffmpeg, cu serverul local pornit:

```bash
npm run build && node scripts/render-social.mjs && npm run build
```

Doar câteva: `node scripts/render-social.mjs bfs-03 fif-reel`. Pozele din galerii au cel mult 1.200 px, așa că pentru publicare reală merită folosite originalele de la fotograf.

### Reîmprospătarea conținutului din site-urile actuale

`scripts/extract.py` citește paginile salvate (homepage, grila de speakeri, programul din API-ul public WordPress) și scrie `data/raw/`. `scripts/assets.py` descarcă și optimizează imaginile, iar `scripts/og.py` generează imaginile de share. Au nevoie de Python 3 cu Pillow.

## Ce este demonstrativ

- **Formularele** nu trimit date nicăieri: salvează cererea în browser (vezi `/pipeline/`) și arată confirmarea. În producție se leagă la un CRM sau la e-mail.
- **Datele 2027** sunt marcate „dată de confirmat”: luna e estimată după ediția 2026.
- **Numărul de participanți** și **beneficiile pachetelor de sponsorizare** nu sunt publice; apar ca „de completat”, respectiv „propunere”.
- **Articolul FoodBiz** este un șablon: textul integral rămâne pe foodbiz.ro.

## Drepturi

Mărcile, logourile, fotografiile, numele și programele aparțin organizatorilor și partenerilor lor. Sunt folosite aici doar pentru a prezenta organizatorilor o propunere de redesign. Depozitul este public, deci aceste materiale sunt vizibile oricui are linkul. Dacă organizatorii o cer, se face privat din **Settings → Danger Zone → Change visibility**, fără să afecteze Vercel.

Fonturi: Archivo și Newsreader (licență SIL Open Font).
