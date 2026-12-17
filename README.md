# Familia FoodBiz – concept de redesign

Concept neoficial de redesign pentru **Food Intel Forum**, **Bucharest Food Summit**, **Timișoara Food Summit** și **FoodBiz**, construit din conținutul public al site-urilor actuale: design nou, SEO și GEO, formulare de vânzare și un asistent AI.

| Ce | Unde |
|---|---|
| Pagina de prezentare | `/` |
| Food Intel Forum (7 pagini) | `/foodintelforum/` |
| Bucharest Food Summit (7 pagini) | `/bucharestfoodsummit/` |
| Timișoara Food Summit (7 pagini) | `/timisoarafoodsummit/` |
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

Apoi deschide <http://localhost:3000>. Comanda generează site-ul în `public/` și pornește un server local. Merge și fără internet; asistentul trece atunci pe modul local.

## Publicare: GitHub + Vercel

1. Codul este pe GitHub, în depozitul public `Food-Summit`. Modificările se urcă din GitHub Desktop: scrii un titlu scurt, apeși **Commit to main**, apoi **Push origin**.
2. Pe [vercel.com](https://vercel.com): **Add New → Project**, alege depozitul și apasă **Deploy**. Setările sunt deja în `vercel.json` (comanda de build, folderul `public`, antetele).
3. Pentru asistentul cu model real: în Vercel, la **Settings → Environment Variables**, adaugă `ANTHROPIC_API_KEY` cu o cheie din [Claude Console](https://platform.claude.com), apoi **Redeploy**. Fără cheie, asistentul răspunde din datele site-ului, în mod local.

Ca să le dai acces celor din companie: trimite-le linkul Vercel și linkul depozitului. Dacă vrei să poată și modifica, invită-i din **Settings → Collaborators**.

> **Demo-ul nu este indexat de Google.** `vercel.json` trimite antetul `X-Robots-Tag: noindex`, iar `robots.txt` din rădăcină blochează crawlerele. Site-urile oficiale rămân singura sursă pentru motoarele de căutare. Fișierele `robots.txt`, `sitemap.xml` și `llms.txt` din folderul fiecărui site sunt versiunile pentru producție.

## Asistentul AI

- `api/chat.js` este o funcție de server care întreabă Claude (`claude-opus-5-5`), cu datele evenimentului ca unic context. Regulile lui sunt în același fișier.
- Dacă serverul nu răspunde (fără cheie, fără internet), `static/js/site.js` caută răspunsul local, în aceleași date. Sub fiecare răspuns scrie din ce mod provine.
- Local, cu model real: autentifică-te cu `ant auth login` sau pornește cu `ANTHROPIC_API_KEY` setat în mediu, apoi `npm run dev`.
- **Netestat aici:** calea cu model real nu a putut fi verificată la construire, pentru că nu exista o cheie. Testeaz-o o dată înainte de prezentare.

## Cum e organizat

```
data/events.mjs      datele editoriale: ediții, tarife, reduceri, echipă, texte
data/raw/*.json      conținut extras automat de pe site-urile actuale
data/author.mjs      numele tău, pentru pagina de prezentare
src/                 șabloanele paginilor (eveniment, FoodBiz, prezentare, plan)
static/              CSS, JavaScript, fonturi, imagini optimizate
api/chat.js          asistentul AI (funcție Vercel)
scripts/             extragerea conținutului, optimizarea imaginilor, imaginile de share
build.mjs            generează tot site-ul în public/
serve.mjs            serverul local
```

### Schimbări frecvente

- **Se anunță data unei ediții 2027:** în `data/events.mjs`, completează `next.when`, `next.start` și `next.end` (format `2027-05-12`). Se actualizează paginile, datele structurate, `llms.txt` și asistentul.
- **Numele tău pe prezentare:** `data/author.mjs`.
- **Tarife, reduceri, echipă, texte:** `data/events.mjs`.
- **Niveluri de sponsorizare:** `SPONSOR_TIERS` din `data/events.mjs`. Beneficiile de acolo sunt o propunere.

După orice modificare: `npm run build`.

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
