// Generatorul celor trei site-uri de eveniment. Același șablon, date diferite.
import { EVENTS, FAMILY, SPONSOR_TIERS } from '../data/events.mjs';
import { esc, slug, eur, page, familyBar, conceptPill, crumbs, breadcrumbLd, faqLd, faqHtml, demoForm, field, select, consent, DEMO_ORIGIN } from './lib.mjs';

const NAV = [
  ['', 'Acasă'], ['program/', 'Program'], ['speakeri/', 'Speakeri'], ['inscriere/', 'Înscriere'],
  ['sponsori/', 'Sponsori'], ['despre/', 'Despre'], ['contact/', 'Contact'],
];
const RO_MONTH = { ianuarie: 1, februarie: 2, martie: 3, aprilie: 4, mai: 5, iunie: 6, iulie: 7, august: 8, septembrie: 9, octombrie: 10, noiembrie: 11, decembrie: 12 };
const BREAK = /^(welcome coffee|coffee break|happy networking|happy break|analiză de produse)/i;
const unquote = (s) => s.replace(/^[\s„“”"«]+|[\s„“”"».]+$/g, '').trim();
const sentence = (s) => (s === s.toUpperCase() && /[A-ZĂÂÎȘȚ]{4}/.test(s) ? s.charAt(0) + s.slice(1).toLowerCase() : s);
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const pad = (t) => t.split(':').map((x) => x.padStart(2, '0')).join(':');

function dayIso(day) {
  const m = day.match(/(\d{1,2})\s+([a-zăâîșț]+)\s*(\d{4})?/i);
  if (!m) return null;
  const mo = RO_MONTH[m[2].toLowerCase()];
  return mo ? `${m[3] || '2026'}-${String(mo).padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}

/** „Nume – Funcție, Organizație: „Titlul prezentării”” → { name, role, talk } */
export function parsePerson(line) {
  let name = line, role = '', talk = '';
  let m = line.match(/^(.+?)\s+[–—-]\s+(.+)$/);
  if (m) { name = m[1]; role = m[2]; } else if ((m = line.match(/^([^,]{4,40}),\s*(.+)$/))) { name = m[1]; role = m[2]; }
  const t = role.match(/^(.*?):\s*(.{12,})$/);
  if (t) { role = t[1]; talk = unquote(t[2]); }
  return { name: name.trim(), role: role.replace(/[.;]\s*$/, '').trim(), talk };
}

/** Aduce o sesiune brută (extrasă automat) la o formă curată, identică pentru toate cele trei site-uri. */
function normalize(s, date) {
  let title = unquote(s.title), kind = '', sub = [], place = '', mods = [], themes = [], groups = [], opening = '';
  const blocks = s.blocks.map((b) => ({ label: b.label, lines: [...b.lines] }));
  let m;
  if ((m = title.match(/^Conferin[țt][ăa]\s*[–:—-]\s*(.+)$/i))) { kind = 'Conferință'; title = unquote(m[1]); }
  else if ((m = title.match(/^Workshop\s*[–:—-]\s*(.+)$/i))) { kind = 'Workshop'; title = unquote(m[1]); }
  else if ((m = title.match(/^(Club\s?Leader\s?Space[^–—]*)[–—]\s*(.+)$/i))) { kind = 'ClubLeaderSpace'; title = unquote(m[2]); }
  else if ((m = title.match(/^CONFERIN[ȚT]A\s+(\d+)\s*(?:[–•—]\s*(.*))?$/i))) {
    kind = `Conferința ${m[1]}`;
    const extra = (m[2] || '').trim();
    const free = blocks.find((b) => !b.label);
    if (free && free.lines.length) { title = unquote(free.lines.shift()); }
    if (/masă rotundă|cină/i.test(extra)) kind += ` · ${extra}`; else if (extra) place = extra === 'USVT' ? 'USVT „Regele Mihai I” din Timișoara' : extra;
  } else if ((m = title.match(/^Deschidere oficial[ăa]/i))) { kind = 'Deschidere'; }
  const isBreak = BREAK.test(title);
  if (isBreak) {
    const parts = title.split(/\s[–—]\s/);
    title = sentence(parts[0].replace(/:$/, ''));
    if (parts[1]) sub.push(parts.slice(1).join(' – '));
  }
  for (const b of blocks) {
    const L = b.label.toLowerCase();
    if (!b.label) sub.push(...b.lines);
    else if (L.startsWith('loca')) place = b.lines.join(', ');
    else if (L.includes('moderator')) mods.push(...b.lines.map((l) => ({ ...parsePerson(l), co: L.startsWith('co') })));
    else if (L.startsWith('tem')) themes.push(...b.lines);
    else if (/^\d/.test(b.label)) opening = b.label.replace(/^\d{1,2}:\d{2}\s*·\s*/, '') + (b.lines.length ? ': ' + b.lines.join(' ') : '');
    else if (L.startsWith('expozi')) sub.push(b.lines.map((l) => l.split(/\s[–—]\s/)[0]).join(' · '));
    else if (b.lines.length) groups.push({ label: b.label.replace(/^Speakers?$/i, 'Speakeri'), people: b.lines.map(parsePerson) });
  }
  const minor = isBreak || mins(s.end) - mins(s.start) <= 15;
  return {
    start: pad(s.start), end: pad(s.end), date, kind, title: sentence(title), sub: sub.map((x) => x.replace(/^[–-]\s*/, '')).filter(Boolean),
    place, mods, themes, groups, opening, minor,
  };
}

export function loadEvent(key, raw) {
  const e = EVENTS[key];
  const days = raw.program.days.map((d) => {
    const date = dayIso(d.day);
    return { label: d.day.replace(/\s*2026$/, ''), date, note: d.note, sessions: d.sessions.map((s) => normalize(s, date)) };
  }).filter((d) => d.sessions.length);
  const main = days.flatMap((d) => d.sessions.filter((s) => !s.minor).map((s) => ({ ...s, day: d.label })));
  const logos = raw.sponsors.reduce((n, t) => n + t.items.length, 0);
  return { ...e, speakers: raw.speakers, sponsors: raw.sponsors, gallery: raw.gallery || [], logo: raw.logo, days, main, counts: { speakers: raw.speakers.length, sessions: main.length, logos, days: days.filter((d) => d.date >= e.last.start && d.date <= e.last.end).length || days.length } };
}

/* ---------- Bucăți comune ------------------------------------------------ */

const A = (e, rel) => `/assets/${e.key}/${rel}`;
const U = (e, rel = '') => `${e.path}/${rel}`;

function header(e, current) {
  const brand = e.key === 'tifs'
    ? `<span class="wordmark">Timișoara<small>Food Summit</small></span>`
    : `<img src="${A(e, 'logo.webp')}" alt="${esc(e.name)}" width="${e.logo.w}" height="${e.logo.h}">`;
  return `${familyBar(e.key)}
<header class="header"><div class="wrap">
<a class="brand" href="${U(e)}" aria-label="${esc(e.name)} – pagina principală">${brand}</a>
<button class="burger" aria-expanded="false" aria-controls="nav" aria-label="Deschide meniul"><span></span><span></span><span></span></button>
<nav class="nav" id="nav" aria-label="Meniu principal">${NAV.map(([p, n]) => `<a href="${U(e, p)}"${p === current ? ' aria-current="page"' : ''}>${n}</a>`).join('')}
<a class="btn btn-primary btn-sm" href="${U(e, 'inscriere/#lista')}">Lista ${e.next.year}</a></nav>
<a class="btn btn-primary btn-sm" href="${U(e, 'inscriere/#lista')}">Vreau la ediția ${e.next.year}</a>
</div></header>`;
}

function footer(e) {
  const dom = e.prod.replace('https://', '');
  return `<footer class="footer"><div class="wrap">
<div class="cols">
<div><p class="big">${esc(e.name)}</p><p>${esc(e.tagline)}</p><p>Ediția a ${e.next.edition}-a · ${e.city} · ${e.next.year}</p></div>
<div><h2>Eveniment</h2><ul>${NAV.slice(1).map(([p, n]) => `<li><a href="${U(e, p)}">${n}</a></li>`).join('')}</ul></div>
<div><h2>Contact</h2><ul><li><a href="mailto:${e.email}">${e.email}</a></li><li><a href="tel:${e.phone.replace(/\s/g, '')}">${e.phone}</a></li><li>${esc(e.city)}, România</li></ul></div>
<div><h2>Familia FoodBiz</h2><ul>${FAMILY.filter((f) => f.key !== e.key).map((f) => `<li><a href="${f.path}">${esc(f.short)}</a></li>`).join('')}</ul></div>
</div>
<div class="legal"><span>© ${e.next.year - 1} ${esc(e.name)}. Toate drepturile aparțin organizatorului.</span><span>Concept de redesign, neoficial. Conținut preluat de pe ${dom}.</span></div>
</div></footer>
${conceptPill()}
<button class="ai-fab" type="button" data-ai-open aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>Întreabă asistentul</button>
<div class="ai-panel" role="dialog" aria-label="Asistentul ${esc(e.name)}" data-ai data-site="${e.key}" data-name="${esc(e.name)}" data-base="${e.path}"></div>`;
}

function shell(e, { current, title, desc, prodPath, body, ld = [], preloadImg }) {
  return page({
    title, desc, canonical: e.prod + prodPath, ogImage: `${DEMO_ORIGIN ? DEMO_ORIGIN + e.path : e.prod}/og.jpg`, siteName: e.name, accent: e.accent,
    favicon: `/assets/${e.key}/favicon.svg`, preloadImg, ld,
    body: `${header(e, current)}\n<main id="continut">\n${body}\n</main>\n${footer(e)}`,
  });
}

function pagehead(e, { eyebrow, h1, lead, trail }) {
  return `<section class="pagehead"><div class="wrap">
${crumbs([{ name: e.name, href: U(e) }, ...trail])}
<p class="eyebrow">${esc(eyebrow)}</p>
<h1 class="h-xl" style="font-size:clamp(38px,6vw,78px)">${h1}</h1>
${lead ? `<p class="lead">${lead}</p>` : ''}
</div></section>`;
}

const speakerCard = (e, s, lazy = true) => `<li class="speaker" data-q="${esc((s.name + ' ' + s.role).toLowerCase())}">
<img src="${A(e, s.img)}" alt="${esc(s.name)}${s.role ? ', ' + esc(s.role) : ''}" width="360" height="360"${lazy ? ' loading="lazy"' : ''} decoding="async">
<h3>${esc(s.name)}</h3>${s.role ? `<p>${esc(s.role)}</p>` : ''}</li>`;

function sponsorWall(e, tiers) {
  return tiers.map((t, i) => `<div class="tier${i === 0 ? ' big' : ''}"><h3>${esc(t.tier)}</h3><ul class="logos">${t.items.map((it) => {
    const img = `<img src="${A(e, it.img)}" alt="${esc(it.name)}" width="${it.w}" height="${it.h}" loading="lazy" decoding="async">`;
    return `<li>${it.url ? `<a href="${esc(it.url)}" rel="noopener sponsored" target="_blank" aria-label="${esc(it.name)}">${img}</a>` : img}</li>`;
  }).join('')}</ul></div>`).join('\n');
}

function sisters(e) {
  return `<div class="sisters">${FAMILY.filter((f) => f.key !== e.key).map((f) => `<a class="sister" href="${f.path}"><small>${esc(f.when)}</small><b>${esc(f.short)}</b><span>${f.key === 'foodbiz' ? 'Știri, interviuri și analize din industrie' : 'Același format, alt moment al anului'}</span></a>`).join('')}</div>`;
}

function waitlistBand(e) {
  return `<section class="section dark cta-band" id="lista-scurta"><div class="wrap">
<p class="eyebrow">Ediția a ${e.next.edition}-a · ${e.next.year}</p>
<h2 class="h-lg">Fii primul care află data și programul</h2>
<p class="lead" style="margin-top:14px">Ediția ${e.last.year} s-a încheiat. Lasă-ți adresa și primești un singur e-mail: când se deschid înscrierile pentru ${e.next.year}, cu tariful de înscriere timpurie.</p>
<form class="waitlist" data-lead="waitlist" data-site="${e.key}" novalidate>
<label class="sr" for="wl-${e.key}">Adresa de e-mail</label>
<input id="wl-${e.key}" name="email" type="email" required autocomplete="email" placeholder="adresa@companie.ro">
<button class="btn btn-primary arrow" type="submit">Anunță-mă</button>
</form>
<div class="form-ok" role="status" aria-live="polite" style="max-width:560px;margin-top:20px"><h3>Ești pe listă.</h3><p>Te anunțăm când se deschid înscrierile pentru ${e.next.year}.</p></div>
</div></section>`;
}

/* ---------- FAQ + date structurate --------------------------------------- */

export function buildFaq(e) {
  const p = e.pricing, pk = Object.fromEntries(p.packages.map((x) => [x.id, x]));
  const corp = p.corporate.map((c) => `${c.pct}% de la ${c.min} participanți`).join(', ');
  return [
    { q: `Când are loc ${e.name} ${e.next.year}?`, a: `Data ediției a ${e.next.edition}-a nu a fost încă anunțată. Ediția ${e.last.year} a avut loc în ${e.last.dates}, la ${e.city}, așa că următoarea este așteptată în ${e.next.when}. Înscrie-te pe lista de așteptare și primești data imediat ce este confirmată.` },
    { q: `Unde se ține ${e.name}?`, a: `La ${e.city}. În ${e.last.year}, conferințele au fost găzduite de ${e.last.venue}. Locația ediției ${e.next.year} se confirmă odată cu programul.` },
    { q: `Cât costă participarea la ${e.name}?`, a: `În ${p.year}, accesul complet la cele trei zile a costat ${eur(pk.full.price)} + TVA, ${pk.opening.name.toLowerCase()} ${eur(pk.opening.price)} + TVA, iar o singură zi de conferințe ${eur(pk.day.price)} + TVA. Tarifele pentru ${e.next.year} se anunță la deschiderea înscrierilor.` },
    { q: 'Există reduceri pentru înscriere timpurie sau pentru companii?', a: `Da. În ${p.year}, înscrierea timpurie a adus până la ${Math.max(...p.early.map((x) => x.pct))}% reducere, iar pachetul corporativ adaugă o reducere în plus: ${corp} din aceeași companie.` },
    { q: 'Ce include taxa de participare?', a: `${p.benefits.join('; ')}.` },
    { q: `Cine participă la ${e.name}?`, a: `Antreprenori și directori din agricultură, producție alimentară și de băuturi, retail și HoReCa, alături de bănci și finanțatori, autorități centrale și locale, universități și institute de cercetare. În ${e.last.year} au urcat pe scenă ${e.counts.speakers} de speakeri.` },
    { q: 'Pot să îmi expun produsele la eveniment?', a: p.expo },
    { q: 'Cum devin sponsor sau partener?', a: `Scrie la ${e.email} sau sună la ${e.phone}. Pe pagina Sponsori găsești nivelurile de parteneriat și un formular prin care primești oferta.` },
    { q: 'Cum mă înscriu și cum se face plata?', a: 'Completezi formularul de pe pagina Înscriere și primești pe e-mail confirmarea și factura. Prețurile sunt în euro și nu conțin TVA, iar locul este rezervat după confirmarea plății.' },
  ];
}

function orgLd(e) {
  return { '@type': 'Organization', '@id': `${e.prod}/#organizator`, name: e.name, url: `${e.prod}/`, logo: `${e.prod}/assets/logo.png`, email: e.email, telephone: e.phone.replace(/\s/g, ''),
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', email: e.email, telephone: e.phone.replace(/\s/g, ''), availableLanguage: ['ro', 'en'] } };
}

function eventLd(e, { withSessions = false } = {}) {
  const place = { '@type': 'Place', name: e.last.venue, address: { '@type': 'PostalAddress', streetAddress: e.last.address.street, addressLocality: e.last.address.locality, addressCountry: e.last.address.country } };
  const soldOut = /sold/i.test(e.last.status);
  const ev = {
    '@type': 'BusinessEvent', '@id': `${e.prod}/#editia-${e.last.year}`,
    name: `${e.name} ${e.last.year}`, description: e.tagline, inLanguage: 'ro',
    startDate: e.last.start, endDate: e.last.end,
    eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: place, image: [`${e.prod}/og.jpg`], url: `${e.prod}/program/`,
    organizer: { '@id': `${e.prod}/#organizator` }, superEvent: { '@id': `${e.prod}/#serie` },
    performer: e.speakers.slice(0, 40).map((s) => ({ '@type': 'Person', name: s.name, ...(s.role ? { jobTitle: s.role } : {}) })),
    offers: e.pricing.packages.map((p) => ({ '@type': 'Offer', name: p.name, price: p.price, priceCurrency: 'EUR', url: `${e.prod}/inscriere/`, availability: soldOut ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock', validFrom: `${e.last.year}-01-15` })),
  };
  if (withSessions) {
    ev.subEvent = e.main.map((s) => ({ '@type': 'Event', name: s.title, startDate: `${s.date}T${s.start}:00+0${s.date >= '2026-10-25' || s.date < '2026-03-29' ? 2 : 3}:00`, endDate: `${s.date}T${s.end}:00+0${s.date >= '2026-10-25' || s.date < '2026-03-29' ? 2 : 3}:00`, location: s.place ? { '@type': 'Place', name: s.place, address: e.city } : place }));
  }
  const series = { '@type': 'EventSeries', '@id': `${e.prod}/#serie`, name: e.name, description: e.tagline, url: `${e.prod}/`, organizer: { '@id': `${e.prod}/#organizator` }, location: { '@type': 'City', name: e.city } };
  const graph = [orgLd(e), series, ev];
  // Când se anunță data 2027: completezi `next.start` / `next.end` în data/events.mjs și apare automat și aici.
  if (e.next.start) {
    graph.push({ '@type': 'BusinessEvent', '@id': `${e.prod}/#editia-${e.next.year}`, name: `${e.name} ${e.next.year}`, startDate: e.next.start, endDate: e.next.end, eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'City', name: e.city }, organizer: { '@id': `${e.prod}/#organizator` }, superEvent: { '@id': `${e.prod}/#serie` }, url: `${e.prod}/` });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

const siteLd = (e) => ({ '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${e.prod}/#site`, name: e.name, url: `${e.prod}/`, inLanguage: 'ro', publisher: { '@id': `${e.prod}/#organizator` } });

/* ---------- Pagini -------------------------------------------------------- */

function home(e) {
  const faq = buildFaq(e);
  const words = e.name.split(' ');
  const h1 = `${esc(words.slice(0, -1).join(' '))} <em>${esc(words.at(-1))}</em> ${e.next.year}`;
  const highlights = e.main.filter((s) => /Conferin|Workshop/.test(s.kind)).slice(0, 6);
  const body = `
<section class="hero">
<div class="hero-bg"${e.heroPos ? ` style="--hero-pos:${e.heroPos}"` : ''}><img src="${A(e, e.heroImg)}" alt="" width="1600" height="1067" fetchpriority="high" decoding="async"></div>
<div class="wrap">
<div>
<span class="chip"><i></i><span>Ediția a ${e.next.edition}-a · ${esc(e.city)} · <b>${esc(e.next.when)}</b></span></span>
<h1 class="h-xl">${h1}</h1>
<p class="lead">${esc(e.tagline)} ${esc(e.lead)}</p>
<div class="hero-cta">
<a class="btn btn-primary arrow" href="${U(e, 'inscriere/#lista')}">Anunță-mă când se deschid înscrierile</a>
<a class="btn btn-ghost" href="${U(e, 'program/')}">Vezi programul ${e.last.year}</a>
</div>
</div>
<aside class="hero-card" aria-label="Pe scurt">
<h2>Pe scurt</h2>
<dl>
<div><dt>Următoarea ediție</dt><dd>${esc(e.next.when)} <span class="badge soft">dată de confirmat</span></dd></div>
<div><dt>Ediția ${e.last.year}</dt><dd>${esc(e.last.dates)} <span class="badge">${esc(e.last.status)}</span></dd></div>
<div><dt>Unde</dt><dd>${esc(e.last.venueShort)}</dd></div>
<div><dt>Pentru cine</dt><dd>Agribusiness · Producție · Retail · HoReCa</dd></div>
</dl>
</aside>
</div>
</section>

<section aria-label="${esc(e.name)} în cifre"><div class="stats">
<div class="stat"><b>${e.last.editionNum}</b><span>ediții organizate</span><small>a ${e.next.edition}-a vine în ${e.next.year}</small></div>
<div class="stat"><b>${e.counts.speakers}</b><span>speakeri</span><small>la ediția ${e.last.year}</small></div>
<div class="stat"><b>${e.counts.sessions}</b><span>conferințe și sesiuni</span><small>în ${e.counts.days} zile</small></div>
<div class="stat"><b>${e.counts.logos}</b><span>sponsori și parteneri</span><small>companii, universități, media</small></div>
</div></section>

<section class="section"><div class="wrap split">
<div>
<p class="eyebrow">Despre eveniment</p>
<h2 class="h-lg">${esc(e.tagline.replace(/\.$/, ''))}</h2>
<p class="lead" style="margin-top:18px">${esc(e.about[0])}</p>
<p>${esc(e.about[1])}</p>
<ul class="tags">${e.themes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<p style="margin-top:26px"><a class="link" href="${U(e, 'despre/')}">Tot ce trebuie să știi despre ${esc(e.name)}</a></p>
</div>
<div class="photo"><img src="${A(e, e.aboutImg)}" alt="Participanți la ${esc(e.name)}" width="1600" height="1067" loading="lazy" decoding="async"></div>
</div></section>

<section class="section dark"><div class="wrap">
<div class="head"><div><p class="eyebrow">Program ${e.last.year}</p><h2 class="h-lg">Ce s-a discutat la ediția a ${e.last.edition}-a</h2></div>
<a class="btn btn-ghost arrow" href="${U(e, 'program/')}">Programul complet</a></div>
<div class="cards">${highlights.map((s, i) => `<article class="card"><span class="num">${esc(s.day)} · ${s.start}–${s.end}</span><h3>${esc(s.title)}</h3>${s.place ? `<p class="muted" style="color:#a89e92">${esc(s.place)}</p>` : ''}</article>`).join('')}</div>
</div></section>

<section class="section"><div class="wrap">
<div class="head"><div><p class="eyebrow">Speakeri</p><h2 class="h-lg">${e.counts.speakers} de oameni care decid în industrie</h2></div>
<a class="btn btn-ghost arrow" href="${U(e, 'speakeri/')}">Toți speakerii</a></div>
<ul class="speakers">${e.speakers.slice(0, 12).map((s) => speakerCard(e, s)).join('')}</ul>
</div></section>

<section class="section alt"><div class="wrap split top">
<div>
<p class="eyebrow">De ce să vii</p>
<h2 class="h-lg">Trei zile, o agendă plină și oamenii potriviți în aceeași sală</h2>
<p class="lead" style="margin-top:18px">Formatul e gândit pentru întâlniri care contează: conferințe scurte, dezbatere reală și pauze lungi, cu produse pe masă.</p>
<p style="margin-top:22px"><a class="btn btn-primary arrow" href="${U(e, 'inscriere/')}">Tarife și înscriere</a></p>
</div>
<ul class="ticks">${e.pricing.benefits.map((b) => `<li>${esc(b)}</li>`).join('')}<li>${esc(e.pricing.expo.split('.')[0])}.</li></ul>
</div></section>

<section class="section"><div class="wrap">
<div class="head"><div><p class="eyebrow">Sponsori și parteneri ${e.last.year}</p><h2 class="h-lg">Companiile care fac evenimentul posibil</h2></div>
<a class="btn btn-ghost arrow" href="${U(e, 'sponsori/')}">Devino sponsor</a></div>
${sponsorWall(e, e.sponsors)}
</div></section>

<section class="section alt"><div class="wrap">
<div class="head"><div><p class="eyebrow">Galerie</p><h2 class="h-lg">Cum arată ${esc(e.name)}</h2></div></div>
<ul class="gallery">${e.gallery.filter((g) => g.w > g.h).slice(0, 7).map((g) => `<li><img src="${A(e, g.img)}" alt="Imagine de la ${esc(e.name)}" width="${g.w}" height="${g.h}" loading="lazy" decoding="async"></li>`).join('')}</ul>
</div></section>

<section class="section"><div class="wrap">
<div class="head"><div><p class="eyebrow">Întrebări frecvente</p><h2 class="h-lg">Răspunsuri scurte, înainte să ne scrii</h2></div></div>
${faqHtml(faq)}
</div></section>

${waitlistBand(e)}

<section class="section"><div class="wrap">
<div class="head"><div><p class="eyebrow">Aceeași familie</p><h2 class="h-lg">Trei evenimente pe an și o revistă zilnică</h2></div></div>
${sisters(e)}
</div></section>`;
  return shell(e, {
    current: '', prodPath: '/', preloadImg: A(e, e.heroImg),
    title: `${e.name} ${e.next.year} – ediția a ${e.next.edition}-a, ${e.city}`,
    desc: `${e.name} ${e.next.year}, ediția a ${e.next.edition}-a, ${e.city}: agribusiness, industrie alimentară, retail și HoReCa. Program, speakeri și listă de așteptare.`,
    ld: [siteLd(e), eventLd(e), faqLd(faq)], body,
  });
}

function sessionHtml(s) {
  const people = (g) => `<details${g.label === 'Speakeri' ? ' open' : ''}><summary>${esc(g.label)} (${g.people.length})</summary><ul>${g.people.map((p) => `<li><b>${esc(p.name)}</b>${p.role ? ` <span>· ${esc(p.role)}</span>` : ''}${p.talk ? `<q>${esc(p.talk)}</q>` : ''}</li>`).join('')}</ul></details>`;
  if (s.minor) {
    return `<article class="session break"><time datetime="${s.date}T${s.start}">${s.start}–${s.end}</time><div><h3>${esc(s.title)}</h3>${s.sub.length ? `<p class="sub muted" style="font-size:15px">${esc(s.sub.join(' · '))}</p>` : ''}</div></article>`;
  }
  return `<article class="session" id="${slug(s.date + '-' + s.start + '-' + s.title).slice(0, 60)}">
<time datetime="${s.date}T${s.start}">${s.start}–${s.end}<small>${mins(s.end) - mins(s.start)} min</small></time>
<div>
${s.kind ? `<span class="kind">${esc(s.kind)}</span>` : ''}
<h3>${esc(s.title)}</h3>
${s.sub.map((x) => `<p class="sub">${esc(x)}</p>`).join('')}
${s.themes.length ? `<ul class="tags" style="margin-top:12px">${s.themes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
<p class="meta">${s.place ? `<span><b>Locație</b>${esc(s.place)}</span>` : ''}${s.mods.map((m) => `<span><b>${m.co ? 'Co-moderator' : 'Moderator'}</b>${esc(m.name)}${m.role ? `, ${esc(m.role)}` : ''}</span>`).join('')}${s.opening ? `<span><b>Deschidere</b>${esc(s.opening)}</span>` : ''}</p>
${s.groups.map(people).join('')}
</div></article>`;
}

function program(e) {
  const trail = [{ name: 'Program', prodPath: '/program/' }];
  const body = `${pagehead(e, { eyebrow: `Program · ediția a ${e.last.edition}-a`, h1: `Programul ${esc(e.name)} ${e.last.year}`, trail,
    lead: `${e.counts.sessions} conferințe și sesiuni în ${e.counts.days} zile, ${esc(e.last.dates)}, la ${esc(e.city)}. Programul ediției ${e.next.year} se publică aici la deschiderea înscrierilor.` })}
<nav class="daytabs" aria-label="Zilele evenimentului"><div class="wrap">${e.days.map((d, i) => `<a href="#ziua-${i + 1}">${esc(d.label)}</a>`).join('')}</div></nav>
<div class="wrap">
${e.days.map((d, i) => `<section class="day" id="ziua-${i + 1}"><h2 class="h-lg"><span>Ziua ${i + 1}</span>${esc(d.label)}</h2>${d.note ? `<p>${esc(d.note)}</p>` : ''}
${d.sessions.map(sessionHtml).join('\n')}</section>`).join('\n')}
</div>
<div style="height:64px"></div>
${waitlistBand(e)}`;
  return shell(e, {
    current: 'program/', prodPath: '/program/',
    title: `Program ${e.name} ${e.last.year}: conferințe, speakeri, ore`,
    desc: `Programul complet ${e.name} ${e.last.year} (${e.last.dates}, ${e.city}): ${e.counts.sessions} conferințe și sesiuni, cu teme, moderatori, speakeri și locații.`,
    ld: [eventLd(e, { withSessions: true }), breadcrumbLd([{ name: e.name }, ...trail], e.prod)], body,
  });
}

function speakers(e) {
  const trail = [{ name: 'Speakeri', prodPath: '/speakeri/' }];
  const body = `${pagehead(e, { eyebrow: `Speakeri · ediția ${e.last.year}`, h1: `Speakerii ${esc(e.name)}`, trail,
    lead: `${e.counts.speakers} de antreprenori, directori, rectori și decidenți publici au urcat pe scenă în ${e.last.year}. Lista pentru ${e.next.year} se anunță odată cu programul.` })}
<section class="section"><div class="wrap">
<div class="filter"><label class="sr" for="cauta">Caută un speaker</label><input id="cauta" type="search" placeholder="Caută după nume, funcție sau companie" data-filter=".speaker" autocomplete="off"><output aria-live="polite">${e.counts.speakers} speakeri</output></div>
<ul class="speakers">${e.speakers.map((s, i) => speakerCard(e, s, i > 11)).join('')}</ul>
</div></section>
${waitlistBand(e)}`;
  const list = { '@context': 'https://schema.org', '@type': 'ItemList', name: `Speakeri ${e.name} ${e.last.year}`, numberOfItems: e.speakers.length,
    itemListElement: e.speakers.map((s, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Person', name: s.name, ...(s.role ? { jobTitle: s.role } : {}), image: `${e.prod}/assets/${s.img}`, performerIn: { '@id': `${e.prod}/#editia-${e.last.year}` } } })) };
  return shell(e, {
    current: 'speakeri/', prodPath: '/speakeri/',
    title: `Speakeri ${e.name} ${e.last.year}: ${e.counts.speakers} de lideri`,
    desc: `${e.counts.speakers} de speakeri la ${e.name} ${e.last.year}: ${e.speakers.slice(0, 3).map((s) => s.name).join(', ')} și alții, din agribusiness, retail și finanțe.`,
    ld: [list, breadcrumbLd([{ name: e.name }, ...trail], e.prod)], body,
  });
}

function register(e) {
  const p = e.pricing, trail = [{ name: 'Înscriere', prodPath: '/inscriere/' }];
  const faq = buildFaq(e).filter((_, i) => [2, 3, 4, 6, 8].includes(i));
  const cfg = { packages: p.packages.map(({ id, name, price }) => ({ id, name, price })), early: p.early, corporate: p.corporate };
  const body = `${pagehead(e, { eyebrow: `Înscriere · ediția ${e.next.year}`, h1: `Participă la ${esc(e.name)}`, trail,
    lead: `Înscrierile pentru ${e.next.year} nu sunt încă deschise. Mai jos sunt tarifele ediției ${p.year}, ca reper, și lista de așteptare: cei înscriși pe listă primesc primii tariful de înscriere timpurie.` })}
<section class="section"><div class="wrap">
<div class="head"><div><p class="eyebrow">Tarife ${p.year} · reper pentru ${e.next.year}</p><h2 class="h-lg">Trei feluri de a participa</h2></div><p class="muted" style="max-width:340px">Prețuri în euro, fără TVA. ${esc(p.deadline)}</p></div>
<div class="prices">${p.packages.map((k, i) => `<article class="price${i === 0 ? ' featured' : ''}"><h3>${esc(k.name)}</h3><p>${esc(k.desc)}${k.extras ? `. ${esc(k.extras.join(', '))}` : ''}.</p><div class="amount">${eur(k.price)}<small>+ TVA</small></div></article>`).join('')}</div>
</div></section>

<section class="section alt"><div class="wrap">
<div class="head"><div><p class="eyebrow">Calculator</p><h2 class="h-lg">Cât costă pentru echipa ta</h2><p class="lead" style="margin-top:12px">Alege pachetul și numărul de colegi. Reducerea pentru companii se aplică automat.</p></div></div>
<div class="calc" data-calc>
<script type="application/json">${JSON.stringify(cfg)}</script>
<div>
<p class="flabel">Pachet</p>
<div class="radio">${p.packages.map((k, i) => `<label><input type="radio" name="pkg" value="${k.id}"${i === 0 ? ' checked' : ''}>${esc(k.name)}<span>${eur(k.price)}</span></label>`).join('')}</div>
<p class="flabel" style="margin-top:22px">Participanți din aceeași companie</p>
<div class="stepper"><button type="button" data-step="-1" aria-label="Mai puțini">−</button><input type="number" name="qty" value="1" min="1" max="30" aria-label="Număr de participanți"><button type="button" data-step="1" aria-label="Mai mulți">+</button></div>
<p class="flabel" style="margin-top:22px">Înscriere timpurie</p>
<div class="radio"><label><input type="radio" name="early" value="0" checked>Fără reducere de înscriere timpurie<span>0%</span></label>${p.early.map((x) => `<label><input type="radio" name="early" value="${x.pct}">${esc(x.label)}<span>−${x.pct}%</span></label>`).join('')}</div>
</div>
<div class="result" aria-live="polite">
<p class="flabel" style="color:#a89e92">Total estimat</p>
<p class="total" data-total>—</p>
<p style="color:#d9d0c5;margin:0">+ TVA</p>
<ul><li>Preț de listă <b data-list>—</b></li><li>Reducere companie <b data-corp>—</b></li><li>Înscriere timpurie <b data-early>—</b></li><li>Economisești <b data-save>—</b></li></ul>
<a class="btn btn-primary arrow" href="#lista">Rezervă acest tarif</a>
<small>Estimare pe baza regulilor din ${p.year}. Oferta finală vine de la organizator.</small>
</div>
</div>
</div></section>

<section class="section"><div class="wrap split top">
<div><p class="eyebrow">Ce primești</p><h2 class="h-lg">Inclus în taxa de participare</h2>
<ul class="ticks" style="margin-top:20px">${p.benefits.map((b) => `<li>${esc(b)}</li>`).join('')}</ul></div>
<div class="card"><span class="num">Pentru producători</span><h3>Adu-ți produsele în fața cumpărătorilor</h3><p>${esc(p.expo)}</p><p><a class="link" href="${U(e, 'sponsori/')}">Vezi pachetele de expunere</a></p></div>
</div></section>

<section class="section alt" id="lista"><div class="wrap split top">
<div><p class="eyebrow">Lista de așteptare ${e.next.year}</p><h2 class="h-lg">Rezervă-ți locul înaintea celorlalți</h2>
<p class="lead" style="margin-top:14px">Ediția ${e.last.year} ${/sold/i.test(e.last.status) ? 's-a încheiat sold out' : 's-a încheiat'}. Completezi o dată, iar când se deschid înscrierile primești oferta cu tariful de înscriere timpurie.</p>
<ul class="ticks" style="margin-top:18px"><li>Fără plată acum și fără obligații</li><li>Confirmare pe e-mail, apoi factură la deschiderea înscrierilor</li><li>Locul se rezervă după confirmarea plății</li></ul></div>
<div class="card">${demoForm({ type: 'register', site: e.key, submit: 'Intră pe lista de așteptare', okTitle: 'Mulțumim, ești pe listă.', okText: `Te contactăm când se deschid înscrierile pentru ${e.name} ${e.next.year}.`,
    fields: [field('name', 'Nume și prenume', { ac: 'name' }), field('company', 'Companie', { ac: 'organization' }), field('email', 'E-mail', { type: 'email', ac: 'email' }), field('phone', 'Telefon', { type: 'tel', required: false, ac: 'tel' }),
      select('package', 'Pachet de interes', p.packages.map((k) => k.name)), field('qty', 'Număr de participanți', { type: 'number', required: false, ph: '1' }), consent()].join('\n') })}</div>
</div></section>

<section class="section"><div class="wrap"><div class="head"><div><p class="eyebrow">Întrebări despre înscriere</p><h2 class="h-lg">Bine de știut</h2></div></div>${faqHtml(faq)}</div></section>`;
  return shell(e, {
    current: 'inscriere/', prodPath: '/inscriere/',
    title: `Înscriere ${e.name} ${e.next.year}: tarife și reduceri`,
    desc: `Tarife ${e.name} de la ${eur(Math.min(...p.packages.map((k) => k.price)))} + TVA (${p.year}), reduceri pentru companii, calculator de preț și lista de așteptare ${e.next.year}.`,
    ld: [faqLd(faq), breadcrumbLd([{ name: e.name }, ...trail], e.prod)], body,
  });
}

function sponsor(e) {
  const trail = [{ name: 'Sponsori', prodPath: '/sponsori/' }];
  const media = e.sponsors.find((t) => /media/i.test(t.tier))?.items.length || 0;
  const body = `${pagehead(e, { eyebrow: `Parteneriate · ediția ${e.next.year}`, h1: `Devino sponsor ${esc(e.name)}`, trail,
    lead: `Pune-ți brandul în fața oamenilor care cumpără, finanțează și reglementează în industria alimentară. Trei zile, aceeași sală, discuții față în față.` })}
<section aria-label="Audiența în cifre"><div class="stats">
<div class="stat"><b>${e.counts.speakers}</b><span>speakeri și decidenți</span><small>pe scenă în ${e.last.year}</small></div>
<div class="stat"><b>${media}</b><span>parteneri media</span><small>presă economică, radio, agro</small></div>
<div class="stat"><b>${e.last.editionNum}</b><span>ediții</span><small>${/sold/i.test(e.last.status) ? `${e.last.year}: sold out` : `fără întrerupere`}</small></div>
<div class="stat"><b>—</b><span>participanți</span><small><span class="todo">de completat de organizator</span></small></div>
</div></section>

<section class="section"><div class="wrap split top">
<div><p class="eyebrow">Cine e în sală</p><h2 class="h-lg">Publicul pe care îl cauți, fără intermediari</h2>
<p class="lead" style="margin-top:16px">${esc(e.lead)}</p></div>
<ul class="ticks"><li>Antreprenori și directori din producție, procesare și agricultură</li><li>Retaileri și cumpărători din HoReCa</li><li>Bănci, finanțatori și consultanți de fonduri europene</li><li>Autorități centrale și locale</li><li>Rectori, cercetători și presă economică</li></ul>
</div></section>

<section class="section alt"><div class="wrap">
<div class="head"><div><p class="eyebrow">Niveluri de parteneriat</p><h2 class="h-lg">Alege cum vrei să fii văzut</h2></div>
<p class="muted" style="max-width:360px"><span class="todo">propunere</span> Nivelurile există deja pe site; beneficiile de mai jos sunt o structură propusă, de validat cu echipa de vânzări.</p></div>
<div class="cards">${SPONSOR_TIERS.map((t, i) => `<article class="card"><span class="num">0${i + 1}</span><h3>${esc(t.name)}</h3><p class="muted">${esc(t.pitch)}</p><ul class="ticks">${t.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('')}
<article class="card" style="background:var(--night);color:#fff;border-color:var(--night)"><span class="num" style="color:#ff8b90">Pe măsură</span><h3>Ai altă idee?</h3><p style="color:#d9d0c5">Lansare de produs, cină privată, studiu prezentat pe scenă: construim pachetul împreună.</p><a class="btn btn-primary arrow" href="#oferta">Cere o ofertă</a></article></div>
</div></section>

<section class="section"><div class="wrap">
<div class="head"><div><p class="eyebrow">Sponsori și parteneri ${e.last.year}</p><h2 class="h-lg">Ești în companie bună</h2></div></div>
${sponsorWall(e, e.sponsors)}
</div></section>

<section class="section dark cta-band" id="oferta"><div class="wrap split top">
<div><p class="eyebrow">Cere oferta ${e.next.year}</p><h2 class="h-lg">Spune-ne ce vrei să obții. Revenim în 24 de ore.</h2>
<p class="lead" style="margin-top:14px">Sau direct: <a href="mailto:${e.email}">${e.email}</a> · <a href="tel:${e.phone.replace(/\s/g, '')}">${e.phone}</a></p></div>
<div class="card" style="background:#fff;color:var(--ink)">${demoForm({ type: 'sponsor', site: e.key, submit: 'Trimite cererea de ofertă', okTitle: 'Cererea a fost înregistrată.', okText: 'Un coleg din echipa de parteneriate te contactează în cel mult o zi lucrătoare.',
    fields: [field('name', 'Nume și prenume', { ac: 'name' }), field('company', 'Companie', { ac: 'organization' }), field('email', 'E-mail', { type: 'email', ac: 'email' }), field('phone', 'Telefon', { type: 'tel', ac: 'tel' }),
      select('tier', 'Nivel de interes', [...SPONSOR_TIERS.map((t) => t.name), 'Încă nu știu']), select('budget', 'Buget orientativ', ['Sub 2.500 €', '2.500 – 5.000 €', '5.000 – 10.000 €', 'Peste 10.000 €', 'Prefer să discutăm']),
      field('goal', 'Ce vrei să obții din parteneriat?', { type: 'textarea', required: false, full: true, ph: 'Ex.: întâlniri cu retaileri, lansarea unui produs, vizibilitate în presă' }), consent()].join('\n') })}</div>
</div></section>`;
  return shell(e, {
    current: 'sponsori/', prodPath: '/sponsori/',
    title: `Devino sponsor ${e.name} ${e.next.year}: pachete și ofertă`,
    desc: `Sponsorizare și parteneriate la ${e.name} ${e.next.year}: niveluri de vizibilitate, expunere de produse, degustări și panel propriu. Cere oferta în 2 minute.`,
    ld: [breadcrumbLd([{ name: e.name }, ...trail], e.prod)], body,
  });
}

function about(e) {
  const trail = [{ name: 'Despre', prodPath: '/despre/' }];
  const places = [...new Set(e.main.map((s) => s.place).filter(Boolean))].slice(0, 5);
  const body = `${pagehead(e, { eyebrow: 'Despre eveniment', h1: `Despre ${esc(e.name)}`, trail, lead: esc(e.tagline) })}
<section class="section"><div class="wrap split top">
<div>${e.about.map((p, i) => `<p${i === 0 ? ' class="lead"' : ''}>${esc(p)}</p>`).join('')}${e.next.note ? `<p><strong>${esc(e.next.note)}</strong></p>` : ''}</div>
<div class="photo"><img src="${A(e, e.aboutImg)}" alt="Imagine de la ${esc(e.name)} ${e.last.year}" width="1600" height="1067" loading="lazy" decoding="async"></div>
</div></section>
<section class="section alt"><div class="wrap">
<div class="head"><div><p class="eyebrow">Formatul</p><h2 class="h-lg">Cum arată cele trei zile</h2></div></div>
<div class="cards">
<article class="card"><span class="num">Seara 1</span><h3>ClubLeaderSpace</h3><p>Întâlnire exclusivă pentru sponsori, parteneri și invitați VIP, înaintea conferințelor.</p></article>
<article class="card"><span class="num">Zilele 2 și 3</span><h3>Conferințe cu dezbatere</h3><p>Fiecare conferință are moderator, speakeri și „generatori de dezbatere” din sală, ca discuția să nu rămână pe scenă.</p></article>
<article class="card"><span class="num">În fiecare pauză</span><h3>Expoziție și degustare</h3><p>Producătorii își prezintă produsele direct retailerilor și cumpărătorilor din HoReCa.</p></article>
</div></div></section>
<section class="section"><div class="wrap split top">
<div><p class="eyebrow">Teme</p><h2 class="h-lg">Despre ce se vorbește</h2><ul class="tags">${e.themes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
<div><p class="eyebrow">Locații ${e.last.year}</p><h2 class="h-md">Unde s-a ținut</h2><ul class="ticks" style="margin-top:14px">${(places.length ? places : [e.last.venue]).map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
</div></section>
<section class="section alt"><div class="wrap">
<div class="head"><div><p class="eyebrow">Echipa</p><h2 class="h-lg">Oamenii din spatele evenimentului</h2></div><a class="btn btn-ghost arrow" href="${U(e, 'contact/')}">Contact</a></div>
<div class="cards four">${e.team.map((t) => `<article class="card"><h3>${esc(t.name)}</h3><p class="muted">${esc(t.role)}</p></article>`).join('')}</div>
</div></section>
${waitlistBand(e)}
<section class="section"><div class="wrap"><div class="head"><div><p class="eyebrow">Aceeași familie</p><h2 class="h-lg">Mai multe evenimente, aceeași comunitate</h2></div></div>${sisters(e)}</div></section>`;
  return shell(e, {
    current: 'despre/', prodPath: '/despre/',
    title: `Despre ${e.name}: format, teme, echipă`,
    desc: `Ce este ${e.name}, cui se adresează și cum se desfășoară: conferințe cu dezbatere, seară ClubLeaderSpace, expoziție și degustare, la ${e.city}.`,
    ld: [{ '@context': 'https://schema.org', '@graph': [orgLd(e), { '@type': 'AboutPage', name: `Despre ${e.name}`, url: `${e.prod}/despre/`, about: { '@id': `${e.prod}/#serie` } }] }, breadcrumbLd([{ name: e.name }, ...trail], e.prod)], body,
  });
}

function contact(e) {
  const trail = [{ name: 'Contact', prodPath: '/contact/' }];
  const body = `${pagehead(e, { eyebrow: 'Contact', h1: 'Hai să vorbim', trail, lead: `Înscrieri, parteneriate, presă sau o întrebare despre ${esc(e.name)}: îți răspunde un om din echipă.` })}
<section class="section"><div class="wrap split top">
<div>
<div class="cards two">
<article class="card"><span class="num">E-mail</span><h3 style="font-size:19px;overflow-wrap:anywhere"><a href="mailto:${e.email}">${e.email}</a></h3></article>
<article class="card"><span class="num">Telefon</span><h3><a href="tel:${e.phone.replace(/\s/g, '')}">${e.phone}</a></h3></article>
</div>
<h2 class="h-md" style="margin:36px 0 14px">Echipa</h2>
<ul class="ticks">${e.team.map((t) => `<li><b>${esc(t.name)}</b> · ${esc(t.role)}</li>`).join('')}</ul>
<p style="margin-top:26px">Vrei să fii sponsor? <a class="link" href="${U(e, 'sponsori/#oferta')}">Cere o ofertă</a></p>
</div>
<div class="card">${demoForm({ type: 'contact', site: e.key, submit: 'Trimite mesajul', okTitle: 'Mesaj trimis.', okText: 'Îți răspundem pe e-mail cât de repede putem.',
    fields: [field('name', 'Nume și prenume', { ac: 'name' }), field('company', 'Funcție / companie', { required: false, ac: 'organization' }), field('email', 'E-mail', { type: 'email', ac: 'email', full: true }),
      select('topic', 'Despre ce este vorba?', ['Înscriere', 'Sponsorizare și parteneriate', 'Speaker', 'Presă', 'Altceva'], { full: true }), field('message', 'Mesajul tău', { type: 'textarea', full: true }), consent()].join('\n') })}</div>
</div></section>`;
  return shell(e, {
    current: 'contact/', prodPath: '/contact/',
    title: `Contact ${e.name}: e-mail, telefon, echipă`,
    desc: `Contactează echipa ${e.name}: ${e.email}, ${e.phone}. Înscrieri, sponsorizări, presă și parteneriate.`,
    ld: [{ '@context': 'https://schema.org', '@graph': [orgLd(e), { '@type': 'ContactPage', name: `Contact ${e.name}`, url: `${e.prod}/contact/` }] }, breadcrumbLd([{ name: e.name }, ...trail], e.prod)], body,
  });
}

/* ---------- Fișiere pentru motoare de căutare și asistenți AI ------------- */

const PAGES = [['', 1.0], ['program/', 0.9], ['speakeri/', 0.8], ['inscriere/', 0.9], ['sponsori/', 0.7], ['despre/', 0.7], ['contact/', 0.5]];

function sitemap(e, today) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(([p, pr]) => `  <url><loc>${e.prod}/${p}</loc><lastmod>${today}</lastmod><priority>${pr.toFixed(1)}</priority></url>`).join('\n')}\n</urlset>\n`;
}

function robots(e) {
  return `# ${e.name} – robots.txt (versiunea de producție)
# Motoarele de căutare și asistenții AI au voie pe tot site-ul public.
User-agent: *
Allow: /

# Crawlere AI numite explicit, ca să nu existe dubii.
User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: PerplexityBot
User-agent: Google-Extended
User-agent: Applebot-Extended
Allow: /

Sitemap: ${e.prod}/sitemap.xml
`;
}

function llms(e) {
  const p = e.pricing;
  return `# ${e.name}

> ${e.tagline} Are loc anual la ${e.city}, România. Ediția a ${e.last.edition}-a: ${e.last.dates} (${e.last.status.toLowerCase()}). Ediția a ${e.next.edition}-a: ${e.next.year}, dată neanunțată încă.

Informații de bază:
- Organizat anual, ${e.last.editionNum} ediții până în ${e.last.year}.
- Public: antreprenori și directori din agribusiness, producție alimentară și de băuturi, retail și HoReCa; bănci, autorități, universități.
- Ediția ${e.last.year}: ${e.counts.speakers} speakeri, ${e.counts.sessions} conferințe și sesiuni, ${e.counts.days} zile, la ${e.last.venue}.
- Tarife ${p.year} (fără TVA): ${p.packages.map((k) => `${k.name} ${k.price} EUR`).join('; ')}.
- Reduceri ${p.year}: înscriere timpurie până la ${Math.max(...p.early.map((x) => x.pct))}%; companii ${p.corporate.map((c) => `${c.pct}% de la ${c.min} participanți`).join(', ')}.
- Contact: ${e.email}, ${e.phone}.

## Pagini
- [Acasă](${e.prod}/): prezentare, cifre, întrebări frecvente
- [Program](${e.prod}/program/): programul ${e.last.year} pe zile, cu teme, moderatori, speakeri și locații
- [Speakeri](${e.prod}/speakeri/): lista completă a speakerilor ${e.last.year}
- [Înscriere](${e.prod}/inscriere/): tarife, reduceri, calculator, listă de așteptare ${e.next.year}
- [Sponsori](${e.prod}/sponsori/): niveluri de parteneriat și cerere de ofertă
- [Despre](${e.prod}/despre/): format, teme, echipă
- [Contact](${e.prod}/contact/)

## Evenimente din aceeași familie
${FAMILY.filter((f) => f.key !== e.key && EVENTS[f.key]).map((f) => `- [${EVENTS[f.key].name}](${EVENTS[f.key].prod}/): ${EVENTS[f.key].tagline}`).join('\n')}
- [FoodBiz](https://foodbiz.ro/): revista de business a industriei agroalimentare din România
`;
}

/** Baza de cunoștințe a asistentului AI: aceleași date din care sunt generate paginile. */
export function knowledge(e) {
  return {
    site: e.key, name: e.name, city: e.city, tagline: e.tagline, email: e.email, phone: e.phone, path: e.path,
    last: e.last, next: e.next, counts: e.counts, themes: e.themes,
    pricing: { year: e.pricing.year, packages: e.pricing.packages, early: e.pricing.early, corporate: e.pricing.corporate, benefits: e.pricing.benefits, expo: e.pricing.expo, deadline: e.pricing.deadline },
    days: e.days.map((d) => ({ label: d.label, date: d.date, sessions: d.sessions.map((s) => ({ start: s.start, end: s.end, kind: s.kind, title: s.title, place: s.place, minor: s.minor, sub: s.sub,
      moderators: s.mods.map((m) => `${m.name}${m.role ? ` (${m.role})` : ''}`), people: s.groups.flatMap((g) => g.people.map((p) => ({ group: g.label, name: p.name, role: p.role, talk: p.talk }))) })) })),
    speakers: e.speakers.map((s) => ({ name: s.name, role: s.role })),
    sponsors: e.sponsors.map((t) => ({ tier: t.tier, names: t.items.map((i) => i.name) })),
    team: e.team, faq: buildFaq(e),
  };
}

function favicon(e) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#ed1c26"/><text x="32" y="42" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="${e.short.length > 3 ? 22 : 26}" fill="#fff">${e.short}</text></svg>`;
}

export function renderEvent(e, today) {
  return {
    'index.html': home(e), 'program/index.html': program(e), 'speakeri/index.html': speakers(e), 'inscriere/index.html': register(e),
    'sponsori/index.html': sponsor(e), 'despre/index.html': about(e), 'contact/index.html': contact(e),
    'sitemap.xml': sitemap(e, today), 'robots.txt': robots(e), 'llms.txt': llms(e), 'knowledge.json': JSON.stringify(knowledge(e)),
    [`../assets/${e.key}/favicon.svg`]: favicon(e),
  };
}
