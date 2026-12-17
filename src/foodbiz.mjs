// FoodBiz: homepage de revistă, șablon de articol și hub-ul de evenimente.
// Titlurile, datele și categoriile vin din API-ul public al foodbiz.ro (data/raw/foodbiz.json).
// Textul articolelor NU este copiat: paginile trimit la articolul original.
import { FAMILY } from '../data/events.mjs';
import { esc, page, familyBar, conceptPill, crumbs, roDate, faqLd, faqHtml, DEMO_ORIGIN } from './lib.mjs';

const PROD = 'https://foodbiz.ro';
const P = '/foodbiz';
const NICE = { 'ȘTIRI': 'Știri', 'INTERVIU': 'Interviuri', 'INTERNAȚIONAL': 'Internațional', 'TEHNOLOGIE': 'Tehnologie', 'ECONOMIE': 'Economie', 'MOZAIC': 'Mozaic', 'TOP 99': 'Top 99', 'VIDEO NEWS': 'Video', 'EVENIMENT & CARTE': 'Evenimente', 'Producție/procesare': 'Producție' };
const nice = (c) => NICE[c] || c;
const CATS = ['Știri', 'Agribusiness', 'Retail', 'Producție', 'HoReCa', 'Tehnologie', 'Interviuri', 'Internațional'];
const tile = (c) => 't' + ((Array.from(c).reduce((n, ch) => n + ch.charCodeAt(0), 0) % 6) + 1);
const short = (iso) => roDate(iso).replace(/\s\d{4}$/, '');
const num = (n) => new Intl.NumberFormat('ro-RO').format(n);

function chrome(current, today) {
  const long = new Intl.DateTimeFormat('ro-RO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(today));
  return `${familyBar('foodbiz')}
<header class="mast"><div class="wrap top">
<a href="${P}/" aria-label="FoodBiz – pagina principală"><img src="/assets/foodbiz/logo.webp" alt="FoodBiz" width="600" height="140"></a>
<p><b>Revista afacerilor Food &amp; Drink din România</b>${esc(long.charAt(0).toUpperCase() + long.slice(1))}</p>
<div class="actions"><a class="btn btn-ghost btn-sm" href="${P}/evenimente/">Evenimente</a><a class="btn btn-primary btn-sm" href="${P}/#newsletter">Newsletter</a></div>
</div></header>
<nav class="catnav" aria-label="Secțiuni"><div class="wrap">${CATS.map((c) => `<a href="${P}/#${c.toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '')}"${c === current ? ' aria-current="true"' : ''}>${c}</a>`).join('')}<a class="evlink" href="${P}/evenimente/"${current === 'ev' ? ' aria-current="true"' : ''}>Evenimente ↗</a></div></nav>`;
}

function footer() {
  return `<footer class="footer"><div class="wrap">
<div class="cols">
<div><p class="big">FoodBiz</p><p>Știri, interviuri și analize din agricultură, producție alimentară, retail și HoReCa.</p></div>
<div><h2>Secțiuni</h2><ul>${CATS.slice(0, 6).map((c) => `<li><a href="${P}/">${c}</a></li>`).join('')}</ul></div>
<div><h2>Contact</h2><ul><li><a href="mailto:contact@foodbiz.ro">contact@foodbiz.ro</a></li><li><a href="tel:+40755135000">+40 755 135 000</a></li></ul></div>
<div><h2>Evenimente</h2><ul>${FAMILY.filter((f) => f.key !== 'foodbiz').map((f) => `<li><a href="${f.path}">${esc(f.short)}</a></li>`).join('')}</ul></div>
</div>
<div class="legal"><span>© 2026 FoodBiz. Toate drepturile aparțin editorului.</span><span>Concept de redesign, neoficial. Titluri preluate de pe foodbiz.ro, cu trimitere la articolele originale.</span></div>
</div></footer>
${conceptPill()}`;
}

const shell = (o, current, today) => page({
  siteName: 'FoodBiz', css: ['/css/foodbiz.css'], bodyClass: 'fb', favicon: '/assets/foodbiz/favicon.svg',
  ogImage: `${DEMO_ORIGIN ? DEMO_ORIGIN + P : PROD}/og.jpg`, ...o,
  body: `${chrome(current, today)}\n<main id="continut">\n${o.body}\n</main>\n${footer()}`,
});

const orgLd = { '@type': 'NewsMediaOrganization', '@id': `${PROD}/#organizatie`, name: 'FoodBiz', url: `${PROD}/`, logo: { '@type': 'ImageObject', url: `${PROD}/wp-content/uploads/2024/10/FoodBiz-logo-rosu.png` }, email: 'contact@foodbiz.ro', sameAs: ['https://www.facebook.com/foodbiz.ro'] };

function evCards(events) {
  return `<div class="evgrid">${Object.values(events).map((e) => `<a class="ev" href="${e.path}/">
<img src="/assets/${e.key}/${e.aboutImg}" alt="" width="1600" height="1067" loading="lazy" decoding="async">
<em class="badge">Ediția a ${e.next.edition}-a</em>
<small>${esc(e.next.when)} · ${esc(e.city)}</small><b>${esc(e.name)}</b><span>${esc(e.tagline)}</span></a>`).join('')}</div>`;
}

function home({ events, today, data }) {
  const posts = data.posts.map((p) => ({ ...p, cats: p.categories.map(nice) }));
  const [lead, ...rest] = posts;
  const used = new Set([lead.url]);
  const latest = rest.slice(0, 6);
  latest.forEach((p) => used.add(p.url));
  const rails = ['Interviuri', 'Agribusiness', 'Internațional', 'Producție', 'Tehnologie', 'Retail', 'Economie', 'HoReCa'].map((c) => {
    const items = posts.filter((p) => p.cats.includes(c) && !used.has(p.url)).slice(0, 4);
    return { c, items };
  }).filter((r) => r.items.length >= 3).slice(0, 4);
  rails.forEach((r) => r.items.forEach((p) => used.add(p.url)));
  const count = (name) => data.categories.find((c) => c.name === name)?.count || 0;

  const body = `
<div class="wrap front">
<article class="lead-story">
<span class="kicker">${esc(lead.cats.filter((c) => c !== 'Știri').join(' · ') || 'Știri')}</span>
<h1><a href="${P}/articol/">${esc(lead.title)}</a></h1>
<p class="dek">Marketplace-urile online le dau producătorilor români acces la consumatori din toată Europa, fără investiții într-o rețea proprie de distribuție.</p>
<p class="dateline">${roDate(lead.date)} · 2 minute de citit</p>
<figure class="art" style="aspect-ratio:auto;padding:clamp(24px,4vw,44px);color:#fff">
<p style="margin:0;font-size:13px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;color:#ff9da1">Cifra zilei</p>
<p style="margin:10px 0 6px;font-size:clamp(54px,8vw,104px);font-weight:850;font-stretch:76%;line-height:.9">358,7 mld. €</p>
<p style="margin:0;font-size:18px;color:#e8e0d6;max-width:44ch">Comerțul online transfrontalier din Europa în 2024–2025. Aproximativ 70% trece prin marketplace-uri.</p>
</figure>
</article>
<aside class="latest" aria-label="Cele mai noi articole">
<h2>Cele mai noi <span>${num(count('ȘTIRI'))} de știri în arhivă</span></h2>
<ul>${latest.map((p) => `<li><time datetime="${p.date}">${short(p.date)}</time><div><span class="kicker">${esc(p.cats[0])}</span><a href="${esc(p.url)}">${esc(p.title)}</a></div></li>`).join('')}</ul>
</aside>
</div>

<section class="ticker" aria-label="FoodBiz în cifre"><div class="wrap">
<div><b>${num(count('ȘTIRI'))}</b><span>știri publicate</span></div>
<div><b>${num(count('INTERVIU'))}</b><span>interviuri cu antreprenori și decidenți</span></div>
<div><b>${num(count('Agribusiness'))}</b><span>articole de agribusiness</span></div>
<div><b>3</b><span>evenimente pe an, în București și Timișoara</span></div>
</div></section>

${rails.slice(0, 2).map(railHtml).join('\n')}

<section class="evband" id="evenimente"><div class="wrap">
<div class="head"><div><p class="eyebrow">Evenimentele FoodBiz</p><h2 class="h-lg">Știrile se citesc. Afacerile se fac față în față.</h2>
<p class="lead" style="margin-top:12px">Trei întâlniri pe an ale industriei, cu oamenii despre care scriem în fiecare zi.</p></div>
<a class="btn btn-ghost arrow" href="${P}/evenimente/">Calendarul ${Object.values(events)[0].next.year}</a></div>
${evCards(events)}
</div></section>

${rails.slice(2).map(railHtml).join('\n')}

<section class="section" id="newsletter"><div class="wrap"><div class="news">
<div><p class="eyebrow">Newsletter</p><h2 class="hl" style="font-size:clamp(30px,3.6vw,46px)">Industria alimentară, o dată pe săptămână, în 5 minute.</h2>
<p class="lead" style="margin-top:12px">Cele mai importante știri, un interviu și datele evenimentelor. Fără spam.</p></div>
<div><form data-lead="newsletter" data-site="foodbiz" novalidate><label class="sr" for="nl">Adresa de e-mail</label><input id="nl" name="email" type="email" required autocomplete="email" placeholder="adresa@companie.ro"><button class="btn btn-primary arrow" type="submit">Abonează-mă</button></form>
<div class="form-ok" role="status" aria-live="polite" style="margin-top:14px"><h3>Te-ai abonat.</h3><p>Primul newsletter ajunge săptămâna viitoare.</p></div>
<p class="form-note" style="margin-top:12px">Formular demonstrativ: adresa rămâne în acest browser.</p></div>
</div></div></section>`;

  function railHtml(r) {
    const id = r.c.toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');
    return `<section class="rail" id="${id}"><div class="wrap"><header><h2>${esc(r.c)}</h2><a class="link" href="${PROD}/">Toate articolele</a></header>
<div class="stories">${r.items.map((p) => `<article class="story"><div class="tile ${tile(r.c)}" aria-hidden="true"><span>${esc(r.c)}</span></div><p class="dateline" style="margin:4px 0 0"><time datetime="${p.date}">${roDate(p.date)}</time></p><h3><a href="${esc(p.url)}">${esc(p.title)}</a></h3></article>`).join('')}</div></div></section>`;
  }

  const ld = { '@context': 'https://schema.org', '@graph': [orgLd,
    { '@type': 'WebSite', '@id': `${PROD}/#site`, name: 'FoodBiz', url: `${PROD}/`, inLanguage: 'ro', publisher: { '@id': `${PROD}/#organizatie` }, potentialAction: { '@type': 'SearchAction', target: `${PROD}/?s={search_term_string}`, 'query-input': 'required name=search_term_string' } },
    { '@type': 'ItemList', name: 'Cele mai noi articole FoodBiz', itemListElement: posts.slice(0, 10).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: p.url, name: p.title })) }] };
  return shell({ title: 'FoodBiz – știri din agribusiness, industria alimentară și retail', desc: 'Revista afacerilor Food & Drink din România: știri zilnice, interviuri și analize din agricultură, producție alimentară, retail și HoReCa.', canonical: `${PROD}/`, ld: [ld], body }, '', today);
}

function article({ events, today, data }) {
  const p = data.posts[0];
  const related = data.posts.slice(1).filter((x) => x.categories.some((c) => p.categories.includes(c))).slice(0, 5);
  const faq = [
    { q: 'Cât de mare este comerțul online transfrontalier din Europa?', a: 'Potrivit datelor citate în articol, comerțul online transfrontalier din Europa a ajuns la 358,7 miliarde de euro în 2024–2025.' },
    { q: 'Ce pondere au marketplace-urile în aceste vânzări?', a: 'Marketplace-urile generează 247,5 miliarde de euro, adică aproximativ 70% din total.' },
  ];
  const bfs = events.bfs;
  const body = `<div class="wrap article">
<article>
${crumbs([{ name: 'FoodBiz', href: `${P}/` }, { name: 'Interviuri', href: `${P}/#interviuri` }, { name: 'Articol' }])}
<span class="kicker">Interviu · Internațional</span>
<h1>${esc(p.title)}</h1>
<p class="dek">Marketplace-urile online le dau producătorilor români acces la consumatori din toată Europa, fără investiții într-o rețea proprie de distribuție.</p>
<div class="byline"><span class="av" aria-hidden="true">FB</span><div><b>Redacția FoodBiz <span class="todo">de semnat cu autorul real</span></b><span>Publicat <time datetime="2026-12-16T16:22">16 decembrie 2026, 16:22</time> · 2 minute de citit</span></div></div>
<aside class="tldr" aria-label="Pe scurt"><h2>Pe scurt</h2><ul>
<li>Comerțul online transfrontalier din Europa: 358,7 miliarde de euro în 2024–2025.</li>
<li>Marketplace-urile aduc aproximativ 70% din această sumă, adică 247,5 miliarde de euro.</li>
<li>Pentru producătorii români, sunt o cale de export fără rețea proprie de distribuție.</li>
</ul></aside>
<div class="prose">
<h2>O piață de sute de miliarde de euro</h2>
<div class="skel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
<h2>Ce înseamnă pentru producătorii români</h2>
<div class="skel" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
</div>
<div class="orig"><span>Acesta este un șablon. Textul integral al articolului rămâne pe foodbiz.ro.</span><a class="btn btn-ghost btn-sm arrow" href="${esc(p.url)}">Citește articolul original</a></div>
<div class="inline-ev"><div><small>Se discută și pe scenă</small><b>Exportul și piețele externe sunt temă la ${esc(bfs.name)} ${bfs.next.year}</b></div><a class="btn btn-primary arrow" href="${bfs.path}/">Vezi evenimentul</a></div>
<h2 class="h-md" style="margin:36px 0 8px">Întrebări frecvente</h2>
${faqHtml(faq)}
</article>
<aside class="side" aria-label="Mai multe">
<div><h2>Din aceeași temă</h2><ul>${related.map((r) => `<li><a href="${esc(r.url)}">${esc(r.title)}</a></li>`).join('')}</ul></div>
<div class="card" style="background:var(--paper-2);border:0"><span class="num">Newsletter</span><h3>O dată pe săptămână, în 5 minute</h3><p class="muted">Știrile care contează și datele evenimentelor.</p><a class="btn btn-primary btn-sm arrow" href="${P}/#newsletter">Abonează-te</a></div>
</aside>
</div>`;
  const ld = { '@context': 'https://schema.org', '@graph': [orgLd, {
    '@type': 'NewsArticle', headline: p.title, inLanguage: 'ro', datePublished: '2026-12-16T16:22:02+00:00', dateModified: '2026-12-16T16:22:49+00:00',
    mainEntityOfPage: p.url, articleSection: ['Interviu', 'Internațional'],
    description: 'Marketplace-urile online le dau producătorilor români acces la consumatori din toată Europa, fără rețea proprie de distribuție.',
    author: { '@type': 'Person', name: 'Numele autorului', url: `${PROD}/author/` }, publisher: { '@id': `${PROD}/#organizatie` },
    image: [`${PROD}/wp-content/uploads/2026/12/Poza.jpg`], isAccessibleForFree: true,
  }] };
  return shell({ title: p.title, desc: 'Marketplace-urile online le dau producătorilor români acces la consumatori din toată Europa. Piața: 358,7 mld. €, din care 70% prin marketplace-uri.', canonical: p.url, ogType: 'article', ld: [ld, faqLd(faq)], body }, 'Interviuri', today);
}

function eventsHub({ events, today }) {
  const list = Object.values(events);
  const body = `<section class="pagehead"><div class="wrap">
${crumbs([{ name: 'FoodBiz', href: `${P}/` }, { name: 'Evenimente' }])}
<p class="eyebrow">Calendar ${list[0].next.year}</p>
<h1 class="h-xl" style="font-size:clamp(38px,6vw,78px);font-family:var(--sans);font-weight:850">Evenimentele FoodBiz</h1>
<p class="lead">Trei întâlniri pe an ale industriei agroalimentare: primăvara și toamna la București, în noiembrie la Timișoara.</p>
</div></section>
<section class="section"><div class="wrap">
${evCards(events)}
<div class="cards" style="margin-top:28px">${list.map((e) => `<article class="card"><span class="num">${esc(e.next.when)} · ${esc(e.city)}</span><h3>${esc(e.name)}</h3><p class="muted">Ediția ${e.last.year}: ${esc(e.last.dates)}, ${e.counts.speakers} speakeri, ${e.counts.sessions} conferințe. ${esc(e.last.status)}.</p>
<p><a class="link" href="${e.path}/program/">Program ${e.last.year}</a> &nbsp; <a class="link" href="${e.path}/inscriere/#lista">Lista ${e.next.year}</a></p></article>`).join('')}</div>
</div></section>
<section class="section alt"><div class="wrap split top">
<div><p class="eyebrow">Pentru companii</p><h2 class="h-lg">Un singur parteneriat, trei scene și o revistă</h2><p class="lead" style="margin-top:14px">Sponsorii evenimentelor apar și în paginile FoodBiz: interviuri, anunțuri și prezență în newsletter.</p></div>
<ul class="ticks">${list.map((e) => `<li><a href="${e.path}/sponsori/"><b>${esc(e.name)}</b></a> · pachete și ofertă</li>`).join('')}</ul>
</div></section>`;
  const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Evenimentele FoodBiz', itemListElement: list.map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: `${e.prod}/`, name: e.name })) };
  return shell({ title: 'Evenimente FoodBiz: calendarul 2027', desc: 'Calendarul evenimentelor FoodBiz: Food Intel Forum (mai), Bucharest Food Summit (septembrie) și Timișoara Food Summit (noiembrie).', canonical: `${PROD}/evenimente/`, ld: [ld], body }, 'ev', today);
}

export async function render(ctx) {
  const data = await ctx.readJson('data/raw/foodbiz.json');
  const c = { ...ctx, data };
  return {
    'foodbiz/index.html': home(c),
    'foodbiz/articol/index.html': article(c),
    'foodbiz/evenimente/index.html': eventsHub(c),
    'assets/foodbiz/favicon.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#ed1c26"/><text x="32" y="43" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="28" fill="#fff">FB</text></svg>',
    'foodbiz/llms.txt': `# FoodBiz\n\n> Revista afacerilor Food & Drink din România: știri zilnice, interviuri și analize din agricultură, producție alimentară, retail și HoReCa. Organizează trei evenimente pe an.\n\n## Secțiuni\n${data.categories.slice(0, 12).map((x) => `- [${nice(x.name)}](${PROD}/${x.slug}/): ${x.count} articole`).join('\n')}\n\n## Evenimente\n${Object.values(ctx.events).map((e) => `- [${e.name}](${e.prod}/): ${e.tagline}`).join('\n')}\n`,
  };
}
