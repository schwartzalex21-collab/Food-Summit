# Scenariu de prezentare (8 minute)

Pornește cu `npm run dev` și deschide <http://localhost:3000>, sau folosește linkul Vercel. Ține deschis un al doilea tab cu site-ul lor actual, pentru comparație.

## Înainte de interviu

- [ ] Completează-ți numele în `data/author.mjs` și rulează `npm run build`.
- [ ] Pune asistentului 5–6 întrebări de-ale tale, ca să îi știi stilul.
- [ ] Deschide `/pipeline/` și apasă „Golește”, ca să pornești cu tabelul gol.
- [ ] Ține minte trei cifre: **495–1.795 €** (bilete vândute fără formular), **132 de cuvinte** (homepage-ul BFS), **68 de pagini** în sitemap-ul BFS.

## 1. Deschiderea (30 de secunde) · pagina `/`

> „M-am uitat la cele patru site-uri ca un client care vrea să cumpere un bilet și ca un sponsor care vrea o ofertă. Apoi le-am refăcut, ca să vă arăt ce aș face, nu doar ce aș spune.”

Arată titlul și cele patru cifre. Nu citi pagina.

## 2. Problema (1 minut) · `/#inainte-dupa`

Alege trei rânduri, nu toate opt:

1. **Ediția curentă:** site-urile afișează „SOLD OUT” pentru evenimente care au trecut și nu spun nimic despre 2027.
2. **Înscriere:** bilete de până la 1.795 € + TVA se vând printr-un e-mail, fără formular.
3. **GEO:** niciun site nu are date structurate de eveniment, iar speakerii BFS apar doar ca poze.

> „Nimic din toate acestea nu e greu de reparat. Dar fiecare înseamnă bilete și sponsori pierduți.”

Spune-o ca pe o oportunitate, nu ca pe o critică: site-urile au conținut foarte bun (speakeri, program, parteneri), doar că nu e pus în valoare.

## 3. Un site, de la cap la coadă (2 minute) · `/bucharestfoodsummit/`

- **Acasă:** promisiunea din hero și fotografiile care se succed, apoi selectorul „Spune-ne cine ești”: apasă pe „Finanțator” și pe „Retailer” ca să se vadă cum se schimbă sesiunile și oamenii.
- **EN:** butonul din meniu deschide versiunea în engleză, pentru invitații din străinătate.
- **Program:** apasă pe o zi, deschide lista de speakeri a unei conferințe. „Tot textul acesta e citit de Google și de ChatGPT. Înainte era într-un singur bloc.”
- **Speakeri:** scrie „Auchan” sau „rector” în căutare.
- **Pe telefon:** micșorează fereastra sau deschide linkul pe telefon și dă-l din mână în mână.

## 4. Sales (1 minut) · `/foodintelforum/inscriere/` și `/bucharestfoodsummit/sponsori/`

- Calculatorul: pune 5 participanți și înscriere timpurie. „Clientul își vede singur prețul și reducerea.”
- Pagina de sponsori: niveluri, public, formular de ofertă. Completează formularul pe loc.
- Deschide `/pipeline/`: cererea e acolo, cu „următorul pas”. „Azi, aceste cereri ajung într-o căsuță de e-mail. Aici devin o listă de lucru.”

Spune deschis: beneficiile pachetelor sunt o propunere, iar numărul de participanți lipsește fiindcă nu e public. „Cu cifrele voastre, pagina aceasta vinde singură.”

## 5. AI (1 minut) · butonul „Întreabă asistentul”

Întrebări care merg bine, în ordinea asta (a doua și a treia se sprijină pe prima):

- „Ce s-a făcut în prima zi?”
- „Și a doua zi?”
- „Cine a moderat?”
- „Cât costă 5 bilete?”, apoi „Dar pentru o singură zi?”
- „În ce sesiune a vorbit Biriș?”
- „Care e capitala Franței?” (arată că nu inventează)

> „Asistentul nu știe nimic în afară de datele evenimentului și rulează în browser, fără costuri și fără internet. L-am testat automat pe peste 1.100 de întrebări. Aceleași date generează paginile, schema pentru Google și fișierul llms.txt.”

Spune deschis și limita: e un motor de reguli, nu un model de limbaj. Pentru conversație liberă se poate lega la Claude; structura e pregătită.

## 6. Marketing (2 minute) · `/marketing/`, apoi `/foodbiz/` și `/plan-seo-geo/`

- **Auditul:** tabelul de canale. Alege două fapte: niciun site nu trimite spre Instagram sau LinkedIn; FIF, TiFS și FoodBiz nu au cont de Instagram. „Conținutul îl aveți deja: speakeri, poze, articole zilnice. Lipsește sistemul care îl scoate în feed.”
- **Macheta:** contul @bucharestfoodsummit (există deja). Apasă pe o postare de speaker: text, hashtaguri, dată, scop. Apoi treci pe FoodBiz.
- **Reel-urile:** lasă-le să ruleze câteva secunde.
- **Calendarul:** „Primele patru săptămâni sunt gata. Le pot programa din prima zi.”
- **Sistemul:** „Postările se generează din aceleași date ca site-urile. Când anunțați un speaker 2027, postarea lui iese singură.”
- FoodBiz și planul SEO/GEO, pe scurt: „Revista aduce audiența, evenimentele o transformă în bilete.”

Spune deschis: cifrele de urmăritori nu le-am putut vedea fără cont, iar nimic nu a fost publicat.

## 7. Închiderea (30 de secunde)

> „Totul e într-un singur depozit, pe care vi-l pot da azi. Conținutul l-am extras automat din site-urile voastre, așa că se poate actualiza la fel. Ce aș face în prima lună e în plan, la faza 1.”

## Întrebări la care să te aștepți

**„Cât a durat?”** Spune adevărul: câteva zile, lucrând cu Claude ca asistent de programare. E un argument pentru rolul de AI specialist, nu o slăbiciune: arată cum lucrezi.

**„De ce nu WordPress?”** Conceptul arată rezultatul, nu impune unealta. Același design și aceleași date structurate se pot pune și într-o temă WordPress, dacă echipa vrea să editeze din panou.

**„E public site-ul acesta?”** Site-ul nu e indexat de Google și e marcat pe fiecare pagină drept concept neoficial. Codul e într-un depozit public pe GitHub, ca să îl puteți vedea; îl pot face privat sau vi-l pot transfera oricând.

**„De unde ai datele?”** Doar din paginile lor publice. Unde nu existau (participanți, pachete, datele 2027), scrie explicit „de completat” sau „propunere”.

**„Ce ai face mai întâi?”** Corecturile rapide de pe site-urile actuale (plan, punctul 1.6): se pot face într-o zi și nu depind de redesign.

**„Tarifele din calculator sunt corecte?”** Sunt cele din 2026, de pe paginile lor de înscriere. Cum se combină exact reducerile e o presupunere (le-am adunat); regula se schimbă într-un singur loc.

## Dacă ceva nu merge

- Pagina nu se încarcă: verifică în terminal că `npm run dev` încă rulează.
- Asistentul dă un răspuns general: reformulează cu un cuvânt-cheie (zi, speaker, preț) sau folosește una dintre sugestiile de sub răspuns.
- Vercel nu merge: folosește varianta locală. Arată la fel.
