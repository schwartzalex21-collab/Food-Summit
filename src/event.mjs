// Generatorul celor trei site-uri de eveniment. Același șablon, date diferite.
import { EVENTS, FAMILY, SPONSOR_TIERS } from '../data/events.mjs';
import { PROMISE, PERSONAS, EN } from '../data/extra.mjs';
import { esc, slug, eur, roDate, page, familyBar, conceptPill, crumbs, breadcrumbLd, faqLd, faqHtml, demoForm, field, select, consent, DEMO_ORIGIN } from './lib.mjs';

const NAV = [
  ['', 'Acasă'], ['program/', 'Program'], ['speakeri/', 'Speakeri'], ['inscriere/', 'Înscriere'],
  ['sponsori/', 'Sponsori'], ['despre/', 'Despre'], ['contact/', 'Contact'],
];
const NAV_EN = { 'program/': 'Programme', 'speakeri/': 'Speakers', 'inscriere/': 'Register', 'sponsori/': 'Sponsors', 'despre/': 'About', 'contact/': 'Contact' };
const eurEn = (n) => '€' + new Intl.NumberFormat('en-GB').format(n);
const ordEn = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const emph = (t) => esc(t).replace(/\*(.+?)\*/g, '<em>$1</em>');
const fold = (t) => String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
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
  line = line.replace(/\s*Programul (summit-ului |evenimentului )?se actualizeaz.*$/i, '').trim();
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
  const nk = (n) => n.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter((t) => t.length > 1).sort().join(' ');
  const where = new Map();
  const note = (name, item) => { const k = nk(name); if (!where.has(k)) where.set(k, []); where.get(k).push(item); };
  days.forEach((d) => d.sessions.forEach((s) => {
    s.groups.forEach((g) => g.people.forEach((x) => note(x.name, { d: d.label, t: `${s.start}–${s.end}`, title: s.title, talk: x.talk, as: g.label === 'Speakeri' ? '' : g.label })));
    s.mods.forEach((m) => note(m.name, { d: d.label, t: `${s.start}–${s.end}`, title: s.title, talk: '', as: m.co ? 'Co-moderator' : 'Moderator' }));
  }));
  const profiles = Object.fromEntries(raw.speakers.map((sp) => [sp.id, { n: sp.name, r: sp.role, i: `/assets/${key}/${sp.img}`, s: where.get(nk(sp.name)) || [] }]));
  const personas = PERSONAS.map((pz) => {
    const score = (text) => { const t = fold(text); return pz.keys.filter((k) => t.includes(k)).length; };
    const ses = main.map((x) => ({ x, n: score([x.title, ...x.sub, ...x.themes, ...x.groups.flatMap((g) => g.people.map((y) => `${y.role} ${y.talk}`))].join(' ')) }))
      .filter((y) => y.n > 0).sort((a, b) => b.n - a.n).slice(0, 3).map((y) => y.x);
    const ppl = raw.speakers.filter((sp) => score(sp.role) > 0).slice(0, 5).map((sp) => sp.id);
    return { ...pz, sessions: ses, speakers: ppl };
  });
  return { ...e, personas, promise: PROMISE[key], en: EN[key], profiles, speakers: raw.speakers, sponsors: raw.sponsors, gallery: raw.gallery || [], logo: raw.logo, days, main, counts: { speakers: raw.speakers.length, sessions: main.length, logos, days: days.filter((d) => d.date >= e.last.start && d.date <= e.last.end).length || days.length } };
}

/* ---------- Bucăți comune ------------------------------------------------ */

const A = (e, rel) => `/assets/${e.key}/${rel}`;
const U = (e, rel = '') => `${e.path}/${rel}`;

function header(e, current, lang = 'ro') {
  const en = lang === 'en';
  const brand = e.key === 'tifs'
    ? `<span class="wordmark">Timișoara<small>Food Summit</small></span>`
    : `<img src="${A(e, 'logo.webp')}" alt="${esc(e.name)}" width="${e.logo.w}" height="${e.logo.h}">`;
  const href = (p) => (en && p === 'inscriere/' ? U(e, 'en/register/') : U(e, p));
  const list = U(e, en ? 'en/register/#lista' : 'inscriere/#lista');
  const other = en ? U(e, current === 'inscriere/' ? 'inscriere/' : '') : U(e, current === 'inscriere/' ? 'en/register/' : 'en/');
  return `${familyBar(e.key)}
<header class="header"><div class="wrap">
<a class="brand" href="${U(e, en ? 'en/' : '')}" aria-label="${esc(e.name)}">${brand}</a>
<button class="burger" aria-expanded="false" aria-controls="nav" aria-label="${en ? 'Open menu' : 'Deschide meniul'}"><span></span><span></span><span></span></button>
<nav class="nav" id="nav" aria-label="${en ? 'Main menu' : 'Meniu principal'}">${NAV.slice(1).map(([p, n]) => `<a href="${href(p)}"${p === current ? ' aria-current="page"' : ''}>${en ? NAV_EN[p] : n}</a>`).join('')}
<a class="langsw" href="${other}" lang="${en ? 'ro' : 'en'}" hreflang="${en ? 'ro' : 'en'}" aria-label="${en ? 'Versiunea în română' : 'English version'}">${en ? 'RO' : 'EN'}</a>
<a class="btn btn-primary" href="${list}">${en ? `Join the ${e.next.year} waitlist` : `Intră pe lista ${e.next.year}`}</a></nav>
<a class="btn btn-primary btn-sm" href="${list}">${en ? `${e.next.year} waitlist` : `Lista ${e.next.year}`}</a>
</div></header>`;
}

const SPARK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';

function footer(e, page, lang = 'ro') {
  const en = lang === 'en';
  const dom = e.prod.replace('https://', '');
  const list = U(e, en ? 'en/register/#lista' : 'inscriere/#lista');
  return `<footer class="footer"><div class="wrap">
<div class="cols">
<div><p class="big">${esc(e.name)}</p><p>${esc(en ? e.en.tagline : e.tagline)}</p></div>
<div><h2>${en ? 'Event' : 'Eveniment'}</h2><ul>${NAV.slice(1).map(([p, n]) => `<li><a href="${en && p === 'inscriere/' ? U(e, 'en/register/') : U(e, p)}">${en ? NAV_EN[p] : n}</a></li>`).join('')}</ul></div>
<div><h2>Contact</h2><ul><li><a href="mailto:${e.email}">${e.email}</a></li><li><a href="tel:${e.phone.replace(/\s/g, '')}">${e.phone}</a></li><li>${esc(en ? e.en.city : e.city)}, ${en ? 'Romania' : 'România'}</li></ul></div>
<div><h2>${en ? 'Same family' : 'Aceeași familie'}</h2><ul>${FAMILY.filter((f) => f.key !== e.key).map((f) => `<li><a href="${f.path}">${esc(f.short)}</a></li>`).join('')}</ul></div>
</div>
<div class="legal"><span>© ${e.next.year - 1} ${esc(e.name)}. ${en ? 'All rights belong to the organiser.' : 'Toate drepturile aparțin organizatorului.'}</span><span>${en ? `Unofficial redesign concept. Content taken from ${dom}.` : `Concept de redesign, neoficial. Conținut preluat de pe ${dom}.`}</span></div>
</div></footer>
<div class="dock"><a class="btn btn-primary" href="${list}">${en ? `${e.next.year} waitlist` : `Lista ${e.next.year}`}</a><button class="ai-fab" type="button" data-ai-open aria-label="${en ? 'Ask the assistant' : 'Întreabă asistentul'}">${SPARK}<span>Asistent</span></button></div>
<button class="ai-fab" type="button" data-ai-open aria-haspopup="dialog">${SPARK}<span>${en ? 'Ask the assistant' : 'Întreabă asistentul'}</span></button>
<div class="ai-panel" role="dialog" aria-label="${en ? 'Event assistant' : 'Asistentul ' + esc(e.name)}" data-ai data-site="${e.key}" data-name="${esc(e.name)}" data-base="${e.path}" data-lang="${lang}" data-page="${page || 'home'}" data-mode="${process.env.ASSISTANT_MODE === 'claude' ? 'claude' : 'local'}"></div>
<dialog class="sheet" id="spk" aria-label="${en ? 'Speaker details' : 'Detalii speaker'}"></dialog>`;
}

function shell(e, { current, title, desc, prodPath, body, ld = [], preloadImg, people = false, lang = 'ro', alt = null }) {
  const data = people ? `\n<script type="application/json" id="spk-data">${JSON.stringify(e.profiles).replace(/</g, '\\u003c')}</script>` : '';
  return page({
    title, desc, canonical: e.prod + prodPath, ogImage: `${DEMO_ORIGIN ? DEMO_ORIGIN + e.path : e.prod}/og.jpg`, siteName: e.name, accent: e.accent,
    favicon: `/assets/${e.key}/favicon.svg`, preloadImg, ld, scripts: ['/js/assistant-engine.js'], lang,
    alternates: alt ? [{ lang: 'ro', href: e.prod + alt.ro }, { lang: 'en', href: e.prod + alt.en }, { lang: 'x-default', href: e.prod + alt.ro }] : [],
    body: `${header(e, current, lang)}\n<main id="continut">\n${body}\n</main>\n${footer(e, current.replace('/', ''), lang)}${data}`,
  });
}

function pagehead(e, { eyebrow, h1, lead, trail }) {
  return `<section class="pagehead"><div class="wrap">
${crumbs([{ name: e.name, href: U(e) }, ...trail])}
<p class="eyebrow">${esc(eyebrow)}</p>
<h1>${h1}</h1>
${lead ? `<p class="lead">${lead}</p>` : ''}
</div></section>`;
}

/** Titlu scurt pentru liste: prima propoziție, cel mult ~95 de caractere. Titlul întreg rămâne pe pagina de program. */
const shortTitle = (t) => { const i = t.search(/[.:?!] /); const c = i >= 24 ? t.slice(0, i) : t; return c.length > 96 ? c.slice(0, 93).replace(/\s+\S*$/, '') + '…' : c; };

const speakerCard = (e, s, lazy = true) => `<li class="speaker" data-q="${esc((s.name + ' ' + s.role).toLowerCase())}"><button type="button" data-spk="${s.id}" aria-haspopup="dialog">
<span class="ph"><img src="${A(e, s.img)}" alt="" width="360" height="360"${lazy ? ' loading="lazy"' : ''} decoding="async"></span>
<span class="nm">${esc(s.name)}</span>${s.role ? `<span class="rl">${esc(s.role)}</span>` : ''}</button></li>`;

function sponsorWall(e, tiers) {
  return tiers.map((t, i) => `<div class="tier${i === 0 ? ' big' : ''}"><h3>${esc(t.tier)}</h3><ul class="logos">${t.items.map((it) => {
    const img = `<img src="${A(e, it.img)}" alt="${esc(it.name)}" width="${it.w}" height="${it.h}" loading="lazy" decoding="async">`;
    return `<li>${it.url ? `<a href="${esc(it.url)}" rel="noopener sponsored" target="_blank" aria-label="${esc(it.name)}">${img}</a>` : img}</li>`;
  }).join('')}</ul></div>`).join('\n');
}

function sisters(e) {
  return `<div class="sisters">${FAMILY.filter((f) => f.key !== e.key).map((f) => `<a class="sister" href="${f.path}"><small>${esc(f.when)}</small><b>${esc(f.short)}</b><span>${f.key === 'foodbiz' ? 'Știri, interviuri și analize din industrie' : 'Același format, alt moment al anului'}</span></a>`).join('')}</div>`;
}

function waitlistBand(e, lang = 'ro') {
  const en = lang === 'en';
  return `<section class="cta inset rv" id="lista-scurta" style="margin-bottom:12px">
<p class="eyebrow">${en ? `${ordEn(e.next.editionNum)} edition · ${esc(e.en.when)}` : `Ediția a ${e.next.edition}-a · ${esc(e.next.when)}`}</p>
<h2 class="h-lg">${en ? 'Be the first to know the <em>date</em>' : 'Fii primul care află <em>data</em>'}</h2>
<p class="lead">${en ? `One e-mail, when registration for ${e.next.year} opens, with the early-registration price.` : `Un singur e-mail, când se deschid înscrierile pentru ${e.next.year}, cu tariful de înscriere timpurie.`}</p>
<form class="waitlist" data-lead="waitlist" data-site="${e.key}" novalidate>
<label class="sr" for="wl-${e.key}">${en ? 'E-mail address' : 'Adresa de e-mail'}</label>
<input id="wl-${e.key}" name="email" type="email" required autocomplete="email" placeholder="${en ? 'you@company.com' : 'adresa@companie.ro'}">
<button class="btn btn-primary arrow" type="submit">${en ? 'Notify me' : 'Anunță-mă'}</button>
</form>
<div class="form-ok" role="status" aria-live="polite" style="max-width:560px;margin-top:20px"><h3>${en ? 'You are on the list.' : 'Ești pe listă.'}</h3><p>${en ? `We will let you know when registration for ${e.next.year} opens.` : `Te anunțăm când se deschid înscrierile pentru ${e.next.year}.`}</p></div>
<p style="margin:26px 0 0"><a class="link" href="${U(e, 'sponsori/#oferta')}" style="color:#fff">${en ? 'Want to be a partner? Request an offer' : 'Vrei să fii partener? Cere o ofertă'}</a></p>
</section>`;
}

/* ---------- FAQ + date structurate --------------------------------------- */

export function buildFaq(e, lang = 'ro') {
  const p = e.pricing, pk = Object.fromEntries(p.packages.map((x) => [x.id, x]));
  if (lang === 'en') {
    const x = e.en, corpEn = p.corporate.map((c) => `${c.pct}% from ${c.min} participants`).join(', ');
    return [
      { q: `When does ${e.name} ${e.next.year} take place?`, a: `The date of the ${ordEn(e.next.editionNum)} edition has not been announced yet. The ${e.last.year} edition took place on ${x.dates} in ${x.city}, so the next one is expected in ${x.when}. Join the waitlist and you get the date as soon as it is confirmed.` },
      { q: `Where is ${e.name} held?`, a: `In ${x.city}, Romania. In ${e.last.year} the conferences were hosted by ${x.venue}. The ${e.next.year} venue is confirmed together with the programme.` },
      { q: `How much does it cost to attend ${e.name}?`, a: `In ${p.year}, full access to the three days cost ${eurEn(pk.full.price)} + VAT, the ${x.packages.opening.name.toLowerCase()} ${eurEn(pk.opening.price)} + VAT and a single conference day ${eurEn(pk.day.price)} + VAT. Prices for ${e.next.year} are announced when registration opens.` },
      { q: 'Are there early-registration or company discounts?', a: `Yes. In ${p.year}, early registration brought up to ${Math.max(...p.early.map((y) => y.pct))}% off, and the company package adds a further discount: ${corpEn} from the same company.` },
      { q: 'What does the participation fee include?', a: `${x.benefits.join('; ')}.` },
      { q: `Who attends ${e.name}?`, a: `Entrepreneurs and executives from agriculture, food and beverage production, retail and HoReCa, alongside banks and investors, central and local authorities, universities and research institutes. ${e.counts.speakers} speakers took the stage in ${e.last.year}.` },
      { q: 'Can I exhibit my products at the event?', a: x.expo },
      { q: 'How do I become a sponsor or partner?', a: `Write to ${e.email} or call ${e.phone}. The Sponsors page lists the partnership levels and has a form to request an offer.` },
      { q: 'How do I register and pay?', a: 'Fill in the form on the Register page and you receive the confirmation and the invoice by e-mail. Prices are in euro and exclude VAT; your seat is reserved once payment is confirmed.' },
      { q: 'In what language are the conferences held?', a: 'In Romanian. Some international guests spoke in English. For translation, ask the team before you register.' },
    ];
  }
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

function home(e, lang = 'ro', news = []) {
  const en = lang === 'en', L = (ro, e2) => (en ? e2 : ro), x = e.en, p = e.pricing;
  const faq = buildFaq(e, lang);
  const top = [faq[0], faq[2], faq[8]];
  const logos = e.sponsors.flatMap((t) => t.items);
  const logoLi = (it, hidden) => `<li${hidden ? ' aria-hidden="true"' : ''}><img src="${A(e, it.img)}" alt="${hidden ? '' : esc(it.name)}" width="${it.w}" height="${it.h}" loading="lazy" decoding="async"></li>`;
  const evDays = e.days.filter((d) => d.date >= e.last.start && d.date <= e.last.end);
  const reg = U(e, en ? 'en/register/#lista' : 'inscriere/#lista');
  const maxEarly = Math.max(...p.early.map((y) => y.pct)), corp = p.corporate[0];
  const band = [
    L(`Lista de așteptare ${e.next.year} e deschisă`, `The ${e.next.year} waitlist is open`),
    L(`Înscriere timpurie: până la −${maxEarly}% în ${p.year}`, `Early registration: up to −${maxEarly}% in ${p.year}`),
    L(`Companii: încă −${corp.pct}% de la ${corp.min} participanți`, `Companies: a further −${corp.pct}% from ${corp.min} participants`),
    L(`Ediția ${e.last.year}: ${e.last.status.toLowerCase()}`, `${e.last.year} edition: ${x.status.toLowerCase()}`),
  ];
  const bandLi = (hidden) => band.map((t) => `<li${hidden ? ' aria-hidden="true"' : ''}>${esc(t)}</li>`).join('');
  // știri: întâi cele care pomenesc evenimentul, apoi cele mai noi
  const key = fold(e.name).split(' ').slice(0, 2).join('-');
  const picked = [...news.filter((n) => n.url.includes(key)), ...news.filter((n) => !n.url.includes(key))].slice(0, 3);
  const dayPanel = evDays.map((d, i) => `<ul class="agenda" role="tabpanel" id="zi-${i}" aria-labelledby="tab-${i}"${i === Math.min(1, evDays.length - 1) ? '' : ' data-off'}>
${d.sessions.filter((s) => !s.minor).map((s) => `<li><time datetime="${s.date}T${s.start}">${s.start}–${s.end}</time><div><b>${esc(shortTitle(s.title))}</b><br><span>${esc([d.label, s.place].filter(Boolean).join(' · '))}</span></div></li>`).join('')}</ul>`).join('\n');
  const body = `
<section class="hero inset slides" style="margin-top:8px${e.heroPos ? `;--hero-pos:${e.heroPos}` : ''}">
<div class="hero-bg">${e.promise.slides.map((img, i) => `<img src="${A(e, img)}" alt="" width="1600" height="1067" style="--i:${i}"${i === 0 ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`).join('')}</div>
<div class="hero-in">
<div class="pills"><span class="pill"><i></i>${L(`Ediția a ${e.next.edition}-a`, `${ordEn(e.next.editionNum)} edition`)}</span><span class="pill">${esc(L(e.city, x.city))}</span><span class="pill">${esc(L(e.next.when, x.when))} · ${L('dată de confirmat', 'date to be confirmed')}</span></div>
<h1 class="h-promise"><span class="kick">${esc(e.name)} ${e.next.year}</span>${emph(L(e.promise.alt[0], e.promise.en))}</h1>
<p class="lead">${esc(L(e.tagline, x.tagline))}</p>
<div class="hero-cta"><a class="btn btn-primary arrow" href="${reg}">${L('Vreau să particip', 'I want to attend')}</a><a class="btn btn-ghost" href="${U(e, 'sponsori/#oferta')}">${L('Vreau să fiu partener', 'I want to be a partner')}</a><a class="link" href="${U(e, 'program/')}">${L(`Vezi ediția ${e.last.year}`, `See the ${e.last.year} edition`)}</a></div>
</div>
</section>
<div class="band inset" aria-label="${L('Pe scurt', 'In short')}"><ul>${bandLi(false)}${bandLi(true)}</ul></div>

<section class="section tight" aria-label="${esc(e.name)}">
<div class="wrap"><div class="stats rv">
<div class="stat"><b data-count="${e.last.editionNum}">${e.last.editionNum}</b><span>${L('ediții', 'editions')}</span><small>${L(`a ${e.next.edition}-a vine în ${e.next.year}`, `the ${ordEn(e.next.editionNum)} comes in ${e.next.year}`)}</small></div>
<div class="stat"><b data-count="${e.counts.speakers}">${e.counts.speakers}</b><span>${L('speakeri', 'speakers')}</span><small>${L(`pe scenă în ${e.last.year}`, `on stage in ${e.last.year}`)}</small></div>
<div class="stat"><b data-count="${e.counts.sessions}">${e.counts.sessions}</b><span>${L('conferințe', 'conferences')}</span><small>${L(`în ${e.counts.days} zile`, `over ${e.counts.days} days`)}</small></div>
<div class="stat"><b data-count="${e.counts.logos}">${e.counts.logos}</b><span>${L('sponsori și parteneri', 'sponsors and partners')}</span><small>${L('companii, universități, media', 'companies, universities, media')}</small></div>
</div></div>
<div class="marquee" style="margin-top:clamp(40px,6vw,72px)"><ul>${logos.map((it) => logoLi(it, false)).join('')}${logos.map((it) => logoLi(it, true)).join('')}</ul></div>
</section>

<section class="section" id="pentru-tine" style="padding-top:clamp(32px,4vw,56px)"><div class="wrap">
<div class="head rv"><div><p class="eyebrow">${L('Pentru tine', 'For you')}</p><h2 class="h-lg">${L('Spune-ne cine ești. Îți arătăm ce e <em>pentru tine</em>.', 'Tell us who you are. We show you what is <em>for you</em>.')}</h2></div></div>
<div class="tabs" role="tablist" aria-label="${L('Cine ești', 'Who you are')}">${e.personas.map((z, i) => `<button type="button" role="tab" id="pt-${z.id}" aria-controls="pp-${z.id}" aria-selected="${i === 0}">${esc(L(z.ro, z.en))}</button>`).join('')}</div>
${e.personas.map((z, i) => `<div class="persona" role="tabpanel" id="pp-${z.id}" aria-labelledby="pt-${z.id}"${i === 0 ? '' : ' data-off'}>
<div><p class="lead">${esc(L(z.gain, z.gainEn))}</p>
${z.sessions.length ? `<p class="plabel">${L(`Din programul ${e.last.year}`, `From the ${e.last.year} programme`)}</p><ul class="agenda small">${z.sessions.map((s) => `<li><time datetime="${s.date}T${s.start}">${esc(s.day)} · ${s.start}</time><div><b>${esc(shortTitle(s.title))}</b></div></li>`).join('')}</ul>` : ''}
<p style="margin-top:26px"><a class="btn btn-dark arrow" href="${reg}">${L('Vreau să particip', 'I want to attend')}</a></p></div>
${z.speakers.length >= 2 ? `<div><p class="plabel">${L('Oameni din zona ta, pe scenă', 'People from your field, on stage')}</p><ul class="minis">${z.speakers.map((id) => { const pr = e.profiles[id]; return `<li><button type="button" data-spk="${id}" aria-haspopup="dialog"><img src="${pr.i}" alt="" width="64" height="64" loading="lazy" decoding="async"><span><b>${esc(pr.n)}</b>${pr.r ? `<small>${esc(pr.r)}</small>` : ''}</span></button></li>`; }).join('')}</ul></div>` : ''}
</div>`).join('\n')}
</div></section>

<section class="section" style="padding-top:0"><div class="wrap">
<div class="head rv"><div><p class="eyebrow">${L('Formatul', 'The format')}</p><h2 class="h-lg">${L('Trei zile, trei feluri de a face <em>business</em>', 'Three days, three ways to do <em>business</em>')}</h2></div><a class="link" href="${U(e, 'despre/')}">${L('Despre eveniment', 'About the event')}</a></div>
<div class="moments">
<article class="moment rv"><img src="${A(e, e.moments[0])}" alt="" width="1600" height="1067" loading="lazy" decoding="async"><small>${L('Zilele 2 și 3', 'Days 2 and 3')}</small><h3>${L('Conferințe cu dezbatere', 'Conferences with debate')}</h3><p>${L('Moderator, speakeri și întrebări din sală la fiecare sesiune.', 'A moderator, speakers and questions from the floor in every session.')}</p></article>
<article class="moment rv" style="--d:.08s"><img src="${A(e, e.moments[1])}" alt="" width="1600" height="1067" loading="lazy" decoding="async"><small>${L('Seara 1', 'Evening 1')}</small><h3>ClubLeaderSpace</h3><p>${L('Seara sponsorilor, partenerilor și invitaților VIP.', 'The evening for sponsors, partners and VIP guests.')}</p></article>
<article class="moment rv" style="--d:.16s"><img src="${A(e, e.moments[2])}" alt="" width="1600" height="1067" loading="lazy" decoding="async"><small>${L('În fiecare pauză', 'At every break')}</small><h3>${L('Expoziție și degustare', 'Exhibition and tasting')}</h3><p>${L('Produsele ajung direct în fața cumpărătorilor.', 'Products go straight in front of buyers.')}</p></article>
</div>
</div></section>

<section class="section" style="padding-top:0">
<div class="wrap"><div class="head rv"><div><p class="eyebrow">${L(`Speakeri ${e.last.year}`, `${e.last.year} speakers`)}</p><h2 class="h-lg">${L(`${e.counts.speakers} de oameni care <em>decid</em> în industrie`, `${e.counts.speakers} people who <em>decide</em> in the industry`)}</h2></div>
<div style="display:flex;gap:18px;align-items:center"><a class="link" href="${U(e, 'speakeri/')}">${L('Toți speakerii', 'All speakers')}</a><div class="railnav"><button type="button" data-rail-prev aria-label="${L('Înapoi', 'Back')}">←</button><button type="button" data-rail-next aria-label="${L('Înainte', 'Forward')}">→</button></div></div></div></div>
<ul class="strip" data-rail>${e.speakers.slice(0, 14).map((s) => speakerCard(e, s)).join('')}</ul>
</section>

<section class="section alt"><div class="wrap">
<div class="head rv"><div><p class="eyebrow">${L(`Program ${e.last.year}`, `${e.last.year} programme`)}</p><h2 class="h-lg">${L('Ce s-a discutat, <em>pe zile</em>', 'What was discussed, <em>day by day</em>')}</h2>${en ? '<p class="lead">Session titles are shown in Romanian, the language of the conferences.</p>' : ''}</div>
<div class="tabs" role="tablist" aria-label="${L('Zilele evenimentului', 'Event days')}">${evDays.map((d, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="zi-${i}" aria-selected="${i === Math.min(1, evDays.length - 1)}">${esc(d.label.split(',')[0])}</button>`).join('')}</div></div>
${dayPanel}
<p style="margin-top:32px"><a class="btn btn-dark arrow" href="${U(e, 'program/')}">${L('Programul complet', 'Full programme')}</a></p>
</div></section>

${picked.length ? `<section class="section"><div class="wrap">
<div class="head rv"><div><p class="eyebrow">${L('Din revista FoodBiz', 'From FoodBiz magazine')}</p><h2 class="h-lg">${L('Ce se întâmplă în <em>industrie</em>', 'What is happening in the <em>industry</em>')}</h2></div><a class="link" href="/foodbiz/">${L('Toate știrile', 'All news')}</a></div>
<div class="cards">${picked.map((n, i) => `<article class="card news rv" style="--d:${i * 0.07}s"><span class="num">${esc(n.categories.filter((c) => c !== 'ȘTIRI')[0] || 'Știri')} · ${roDate(n.date)}</span><h3><a href="${esc(n.url)}" rel="noopener">${esc(n.title)}</a></h3></article>`).join('')}</div>
</div></section>` : ''}

<section class="section"${picked.length ? ' style="padding-top:0"' : ''}><div class="wrap split top">
<div class="rv"><p class="eyebrow">${L('Întrebări frecvente', 'Frequently asked')}</p><h2 class="h-lg">${L('Pe scurt, înainte să ne <em>scrii</em>', 'In short, before you <em>write</em> to us')}</h2>
<p style="margin-top:26px"><a class="link" href="${U(e, en ? 'en/register/#intrebari' : 'inscriere/#intrebari')}">${L('Toate întrebările', 'All questions')}</a></p></div>
<div class="rv">${faqHtml(top)}</div>
</div></section>

${waitlistBand(e, lang)}`;
  return shell(e, {
    current: '', prodPath: en ? '/en/' : '/', preloadImg: A(e, e.promise.slides[0]), people: true, lang, alt: { ro: '/', en: '/en/' },
    title: L(`${e.name} ${e.next.year} – ediția a ${e.next.edition}-a, ${e.city}`, `${e.name} ${e.next.year} – ${ordEn(e.next.editionNum)} edition, ${x.city}`),
    desc: L(`${e.name} ${e.next.year}, ediția a ${e.next.edition}-a, ${e.city}: agribusiness, industrie alimentară, retail și HoReCa. Program, speakeri și listă de așteptare.`,
      `${e.name} ${e.next.year}, ${x.city}, Romania: agribusiness, food industry, retail and HoReCa. Programme, speakers and the ${e.next.year} waitlist.`),
    ld: [siteLd(e), eventLd(e), faqLd(faq)], body,
  });
}

function sessionHtml(s) {
  const people = (g) => `<details${g.label === 'Speakeri' ? ' open' : ''}><summary>${esc(g.label)} (${g.people.length})</summary><ul>${g.people.map((p) => `<li><b>${esc(p.name)}</b>${p.role ? ` <span>· ${esc(p.role)}</span>` : ''}${p.talk ? `<q>${esc(p.talk)}</q>` : ''}</li>`).join('')}</ul></details>`;
  if (s.minor) {
    return `<article class="session break"><time datetime="${s.date}T${s.start}">${s.start}–${s.end}</time><div><h3>${esc(s.title)}</h3>${s.sub.length ? `<p class="sub muted" style="font-size:15px">${esc(s.sub.join(' · '))}</p>` : ''}</div></article>`;
  }
  const hay = [s.title, s.kind, s.place, ...s.sub, ...s.themes, ...s.mods.map((m) => m.name + ' ' + m.role), ...s.groups.flatMap((g) => g.people.map((x) => `${x.name} ${x.role} ${x.talk}`))].join(' ').toLowerCase();
  return `<article class="session" data-s="${esc(hay)}" id="${slug(s.date + '-' + s.start + '-' + s.title).slice(0, 60)}">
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
  const body = `${pagehead(e, { eyebrow: `Ediția a ${e.last.edition}-a · ${e.last.dates}`, h1: `Programul <em>${e.last.year}</em>`, trail,
    lead: `${e.counts.sessions} conferințe în ${e.counts.days} zile, la ${esc(e.city)}. Programul ediției ${e.next.year} apare aici la deschiderea înscrierilor.` })}
<div class="daytabs"><div class="wrap progtools">
<nav class="tabs" aria-label="Zilele evenimentului">${e.days.map((d, i) => `<a href="#ziua-${i + 1}">${esc(d.label)}</a>`).join('')}</nav>
<div class="filter" style="margin:0"><label class="sr" for="cauta-p">Caută în program</label><input id="cauta-p" type="search" placeholder="Caută un nume sau o temă" data-search=".session" autocomplete="off" style="min-height:50px"><output aria-live="polite"></output></div>
</div></div>
<div class="wrap">
${e.days.map((d, i) => `<section class="day" id="ziua-${i + 1}"><h2 class="h-lg">${esc(d.label)}<span>Ziua ${i + 1}</span></h2>${d.note ? `<p>${esc(d.note)}</p>` : ''}
${d.sessions.map(sessionHtml).join('\n')}</section>`).join('\n')}
</div>
<div style="height:clamp(56px,8vw,112px)"></div>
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
  const body = `${pagehead(e, { eyebrow: `Ediția ${e.last.year}`, h1: `${e.counts.speakers} de <em>speakeri</em>`, trail,
    lead: `Antreprenori, directori, rectori și decidenți publici. Apasă pe un nume ca să vezi în ce sesiune a vorbit. Lista pentru ${e.next.year} se anunță odată cu programul.` })}
<section class="section" style="padding-top:8px"><div class="wrap">
<div class="filter"><label class="sr" for="cauta">Caută un speaker</label><input id="cauta" type="search" placeholder="Caută după nume, funcție sau companie" data-filter=".speaker" autocomplete="off"><output aria-live="polite">${e.counts.speakers} speakeri</output></div>
<ul class="speakers">${e.speakers.map((s, i) => speakerCard(e, s, i > 9)).join('')}</ul>
</div></section>
${waitlistBand(e)}`;
  const list = { '@context': 'https://schema.org', '@type': 'ItemList', name: `Speakeri ${e.name} ${e.last.year}`, numberOfItems: e.speakers.length,
    itemListElement: e.speakers.map((s, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Person', name: s.name, ...(s.role ? { jobTitle: s.role } : {}), image: `${e.prod}/assets/${s.img}`, performerIn: { '@id': `${e.prod}/#editia-${e.last.year}` } } })) };
  return shell(e, {
    current: 'speakeri/', prodPath: '/speakeri/', people: true,
    title: `Speakeri ${e.name} ${e.last.year}: ${e.counts.speakers} de lideri`,
    desc: `${e.counts.speakers} de speakeri la ${e.name} ${e.last.year}: ${e.speakers.slice(0, 3).map((s) => s.name).join(', ')} și alții, din agribusiness, retail și finanțe.`,
    ld: [list, breadcrumbLd([{ name: e.name }, ...trail], e.prod)], body,
  });
}

function register(e, lang = 'ro') {
  const en = lang === 'en', L = (ro, e2) => (en ? e2 : ro), x = e.en, money = en ? eurEn : eur, vat = L('TVA', 'VAT');
  const p = e.pricing, trail = [{ name: L('Înscriere', 'Register'), prodPath: en ? '/en/register/' : '/inscriere/' }];
  const faq = buildFaq(e, lang);
  const pkgName = (k) => (en ? x.packages[k.id].name : k.name), pkgDesc = (k) => (en ? x.packages[k.id].desc : k.desc);
  const cfg = { packages: p.packages.map((k) => ({ id: k.id, name: pkgName(k), price: k.price })), early: p.early, corporate: p.corporate, lang };
  const soldOut = /sold/i.test(e.last.status);
  const body = `<section class="pagehead"><div class="wrap">
${crumbs([{ name: e.name, href: U(e, en ? 'en/' : '') }, { name: trail[0].name }])}
<p class="eyebrow">${L(`Ediția ${e.next.year}`, `${e.next.year} edition`)}</p>
<h1>${L(`Vino la <em>${esc(e.name)}</em>`, `Come to <em>${esc(e.name)}</em>`)}</h1>
<p class="lead">${L(`Înscrierile pentru ${e.next.year} nu sunt încă deschise. Mai jos sunt tarifele ediției ${p.year}, ca reper, și lista de așteptare: cei de pe listă primesc primii tariful de înscriere timpurie.`,
    `Registration for ${e.next.year} is not open yet. Below are the ${p.year} prices, for reference, and the waitlist: people on the list are the first to get the early-registration price.`)}</p>
</div></section>
<section class="section" style="padding-top:8px"><div class="wrap">
<div class="prices">${p.packages.map((k, i) => `<article class="price rv${i === 0 ? ' featured' : ''}" style="--d:${i * 0.07}s">${i === 0 ? `<span class="tag">${L('Toate cele 3 zile', 'All 3 days')}</span>` : ''}<h3>${esc(pkgName(k))}</h3><p>${esc(pkgDesc(k))}${!en && k.extras ? `. ${esc(k.extras.join(', '))}` : ''}.</p><div class="amount">${money(k.price)}<small>+ ${vat}</small></div></article>`).join('')}</div>
<p class="muted" style="margin-top:18px;font-size:15px">${L(`Tarife ${p.year}, în euro, fără TVA. ${esc(p.deadline)}`, `${p.year} prices, in euro, excluding VAT. ${esc(x.deadline)}`)}</p>
</div></section>

<section class="section alt"><div class="wrap">
<div class="head rv"><div><p class="eyebrow">${L('Calculator', 'Calculator')}</p><h2 class="h-lg">${L('Cât costă pentru <em>echipa</em> ta', 'What it costs for your <em>team</em>')}</h2><p class="lead">${L('Alege pachetul și numărul de colegi. Reducerea de companie se aplică singură.', 'Pick the package and the number of colleagues. The company discount applies automatically.')}</p></div></div>
<div class="calc rv" data-calc>
<script type="application/json">${JSON.stringify(cfg)}</script>
<div>
<p class="flabel">${L('Pachet', 'Package')}</p>
<div class="radio">${p.packages.map((k, i) => `<label><input type="radio" name="pkg" value="${k.id}"${i === 0 ? ' checked' : ''}>${esc(pkgName(k))}<span>${money(k.price)}</span></label>`).join('')}</div>
<p class="flabel" style="margin-top:26px">${L('Participanți din aceeași companie', 'Participants from the same company')}</p>
<div class="stepper"><button type="button" data-step="-1" aria-label="${L('Mai puțini', 'Fewer')}">−</button><input type="number" name="qty" value="1" min="1" max="30" aria-label="${L('Număr de participanți', 'Number of participants')}"><button type="button" data-step="1" aria-label="${L('Mai mulți', 'More')}">+</button></div>
<p class="flabel" style="margin-top:26px">${L('Înscriere timpurie', 'Early registration')}</p>
<div class="radio"><label><input type="radio" name="early" value="0" checked>${L('Fără reducere', 'No discount')}<span>0%</span></label>${p.early.map((y, i) => `<label><input type="radio" name="early" value="${y.pct}">${esc(en ? x.early[i] : y.label)}<span>−${y.pct}%</span></label>`).join('')}</div>
</div>
<div class="result" aria-live="polite">
<p class="flabel" style="color:#9c9ca3">${L('Total estimat', 'Estimated total')}</p>
<p class="total" data-total>—</p>
<p style="color:#c9c9ce;margin:0">+ ${vat}</p>
<ul><li>${L('Preț de listă', 'List price')} <b data-list>—</b></li><li>${L('Reducere de companie', 'Company discount')} <b data-corp>—</b></li><li>${L('Înscriere timpurie', 'Early registration')} <b data-early>—</b></li><li>${L('Economisești', 'You save')} <b data-save>—</b></li></ul>
<a class="btn btn-primary arrow" href="#lista" data-reserve>${L('Rezervă acest tarif', 'Reserve this price')}</a>
<small>${L(`Estimare pe regulile din ${p.year}. Oferta finală vine de la organizator.`, `An estimate based on ${p.year} rules. The final offer comes from the organiser.`)}</small>
</div>
</div>
</div></section>

<section class="section"><div class="wrap split top">
<div class="rv"><p class="eyebrow">${L('Ce primești', 'What you get')}</p><h2 class="h-lg">${L('Inclus în <em>taxă</em>', 'Included in the <em>fee</em>')}</h2>
<ul class="ticks" style="margin-top:26px">${(en ? x.benefits : p.benefits).map((b) => `<li>${esc(b)}</li>`).join('')}</ul></div>
<div class="card rv"><span class="num">${L('Pentru producători', 'For producers')}</span><h3>${L('Adu-ți produsele în fața cumpărătorilor', 'Put your products in front of buyers')}</h3><p>${esc(en ? x.expo : p.expo)}</p><p><a class="link" href="${U(e, 'sponsori/')}">${L('Vezi pachetele de expunere', 'See the exposure packages')}</a></p></div>
</div></section>

<section class="cta inset" id="lista"><div class="split top">
<div><p class="eyebrow">${L(`Lista de așteptare ${e.next.year}`, `${e.next.year} waitlist`)}</p><h2 class="h-lg">${L('Rezervă-ți locul <em>înaintea</em> celorlalți', 'Hold your seat <em>ahead</em> of the rest')}</h2>
<p class="lead">${L(`Ediția ${e.last.year} ${soldOut ? 's-a încheiat sold out' : 's-a încheiat'}. Completezi o dată și primești oferta când se deschid înscrierile.`, `The ${e.last.year} edition ${soldOut ? 'sold out' : 'has ended'}. Fill this in once and you get the offer when registration opens.`)}</p>
<ul class="ticks" style="margin-top:22px;color:#e6e6e8"><li>${L('Fără plată acum și fără obligații', 'No payment now and no obligation')}</li><li>${L('Confirmare și factură pe e-mail', 'Confirmation and invoice by e-mail')}</li><li>${L('Locul se rezervă după confirmarea plății', 'Your seat is reserved once payment is confirmed')}</li></ul></div>
<div class="formcard">
<form class="form" data-lead="register" data-site="${e.key}" data-steps novalidate>
<div class="steps full" aria-hidden="true"><i class="on"></i><i></i></div>
<div class="form full" data-stepbox="1">
${select('package', L('Pachet de interes', 'Package of interest'), p.packages.map(pkgName), { full: true })}
${field('qty', L('Câți participanți sunteți?', 'How many participants?'), { type: 'number', required: false, ph: '1', full: true })}
<div class="full"><button class="btn btn-dark arrow" type="button" data-next>${L('Continuă', 'Continue')}</button></div>
</div>
<div class="form full" data-stepbox="2">
${field('name', L('Nume și prenume', 'Full name'), { ac: 'name' })}${field('company', L('Companie', 'Company'), { ac: 'organization' })}${field('email', 'E-mail', { type: 'email', ac: 'email' })}${field('phone', L('Telefon', 'Phone'), { type: 'tel', required: false, ac: 'tel' })}
<label class="consent full"><input type="checkbox" name="gdpr" required><span>${L('Sunt de acord să fiu contactat(ă) în legătură cu această solicitare. Datele sunt folosite doar în acest scop.', 'I agree to be contacted about this request. The data is used only for this purpose.')}</span></label>
<div class="full" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-primary arrow" type="submit">${L('Intră pe lista de așteptare', 'Join the waitlist')}</button><button class="btn btn-ghost" type="button" data-prev>${L('Înapoi', 'Back')}</button></div>
<p class="form-note full">${L('Formular demonstrativ: datele rămân în acest browser și nu sunt trimise nicăieri.', 'Demo form: the data stays in this browser and is not sent anywhere.')}</p>
</div>
</form>
<div class="form-ok" role="status" aria-live="polite"><h3>${L('Mulțumim, ești pe listă.', 'Thank you, you are on the list.')}</h3><p>${L(`Te contactăm când se deschid înscrierile pentru ${esc(e.name)} ${e.next.year}.`, `We will contact you when registration for ${esc(e.name)} ${e.next.year} opens.`)}</p></div>
</div>
</div></section>

<section class="section" id="intrebari"><div class="wrap split top">
<div class="rv"><p class="eyebrow">${L('Întrebări frecvente', 'Frequently asked')}</p><h2 class="h-lg">${L('Bine de <em>știut</em>', 'Good to <em>know</em>')}</h2><p class="lead" style="margin-top:18px">${L('Nu găsești răspunsul? Întreabă asistentul din colțul paginii.', 'Cannot find the answer? Ask the assistant in the corner of the page.')}</p></div>
<div class="rv">${faqHtml(faq)}</div>
</div></section>`;
  return shell(e, {
    current: 'inscriere/', prodPath: en ? '/en/register/' : '/inscriere/', lang, alt: { ro: '/inscriere/', en: '/en/register/' },
    title: L(`Înscriere ${e.name} ${e.next.year}: tarife și reduceri`, `Register for ${e.name} ${e.next.year}: prices and discounts`),
    desc: L(`Tarife ${e.name} de la ${eur(Math.min(...p.packages.map((k) => k.price)))} + TVA (${p.year}), reduceri pentru companii, calculator de preț și lista de așteptare ${e.next.year}.`,
      `${e.name} prices from ${eurEn(Math.min(...p.packages.map((k) => k.price)))} + VAT (${p.year}), company discounts, a price calculator and the ${e.next.year} waitlist.`),
    ld: [faqLd(faq), breadcrumbLd([{ name: e.name }, ...trail], e.prod)], body,
  });
}

function sponsor(e) {
  const trail = [{ name: 'Sponsori', prodPath: '/sponsori/' }];
  const media = e.sponsors.find((t) => /media/i.test(t.tier))?.items.length || 0;
  const body = `${pagehead(e, { eyebrow: `Parteneriate · ediția ${e.next.year}`, h1: `Devino <em>sponsor</em>`, trail,
    lead: `Pune-ți brandul în fața oamenilor care cumpără, finanțează și reglementează în industria alimentară. Trei zile, aceeași sală, discuții față în față.` })}
<section class="section tight" aria-label="Audiența în cifre"><div class="wrap"><div class="stats rv">
<div class="stat"><b>${e.counts.speakers}</b><span>speakeri și decidenți</span><small>pe scenă în ${e.last.year}</small></div>
<div class="stat"><b>${media}</b><span>parteneri media</span><small>presă economică, radio, agro</small></div>
<div class="stat"><b>${e.last.editionNum}</b><span>ediții</span><small>${/sold/i.test(e.last.status) ? `${e.last.year}: sold out` : `fără întrerupere`}</small></div>
<div class="stat"><b>—</b><span>participanți</span><small><span class="todo">de completat de organizator</span></small></div>
</div></div></section>

<section class="section"><div class="wrap split top">
<div><p class="eyebrow">Cine e în sală</p><h2 class="h-lg">Publicul pe care îl cauți, <em>față în față</em></h2>
<p class="lead" style="margin-top:16px">${esc(e.lead)}</p></div>
<ul class="ticks"><li>Antreprenori și directori din producție, procesare și agricultură</li><li>Retaileri și cumpărători din HoReCa</li><li>Bănci, finanțatori și consultanți de fonduri europene</li><li>Autorități centrale și locale</li><li>Rectori, cercetători și presă economică</li></ul>
</div></section>

<section class="section alt"><div class="wrap">
<div class="head"><div><p class="eyebrow">Niveluri de parteneriat</p><h2 class="h-lg">Alege cum vrei să fii <em>văzut</em></h2></div>
<p class="muted" style="max-width:360px"><span class="todo">propunere</span> Nivelurile există deja pe site; beneficiile de mai jos sunt o structură propusă, de validat cu echipa de vânzări.</p></div>
<div class="cards">${SPONSOR_TIERS.map((t, i) => `<article class="card"><span class="num">0${i + 1}</span><h3>${esc(t.name)}</h3><p class="muted">${esc(t.pitch)}</p><ul class="ticks">${t.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('')}
<article class="card" style="background:var(--ink);color:#fff"><span class="num" style="color:#9c9ca3">Pe măsură</span><h3>Ai altă idee?</h3><p style="color:#c9c9ce">Lansare de produs, cină privată, studiu prezentat pe scenă: construim pachetul împreună.</p><a class="btn btn-primary arrow" href="#oferta">Cere o ofertă</a></article></div>
</div></section>

<section class="section"><div class="wrap">
<div class="head"><div><p class="eyebrow">Sponsori și parteneri ${e.last.year}</p><h2 class="h-lg">Ești în companie <em>bună</em></h2></div></div>
${sponsorWall(e, e.sponsors)}
</div></section>

<section class="cta inset" id="oferta" style="margin-bottom:12px"><div class="split top">
<div><p class="eyebrow">Cere oferta ${e.next.year}</p><h2 class="h-lg">Spune-ne ce vrei să <em>obții</em></h2>
<p class="lead">Revenim într-o zi lucrătoare. Sau direct: <a href="mailto:${e.email}">${e.email}</a> · <a href="tel:${e.phone.replace(/\s/g, '')}">${e.phone}</a></p></div>
<div class="formcard">${demoForm({ type: 'sponsor', site: e.key, submit: 'Trimite cererea de ofertă', okTitle: 'Cererea a fost înregistrată.', okText: 'Un coleg din echipa de parteneriate te contactează în cel mult o zi lucrătoare.',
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
  const body = `${pagehead(e, { eyebrow: 'Despre eveniment', h1: `Despre <em>eveniment</em>`, trail, lead: esc(e.tagline) })}
<section class="section"><div class="wrap split top">
<div>${e.about.map((p, i) => `<p${i === 0 ? ' class="lead"' : ''}>${esc(p)}</p>`).join('')}${e.next.note ? `<p><strong>${esc(e.next.note)}</strong></p>` : ''}</div>
<div class="photo"><img src="${A(e, e.aboutImg)}" alt="Imagine de la ${esc(e.name)} ${e.last.year}" width="1600" height="1067" loading="lazy" decoding="async"></div>
</div></section>
<section class="section" style="padding-top:0"><div class="wrap">
<ul class="gallery rv">${e.gallery.filter((g) => g.w > g.h).slice(0, 7).map((g) => `<li><img src="${A(e, g.img)}" alt="Imagine de la ${esc(e.name)}" width="${g.w}" height="${g.h}" loading="lazy" decoding="async"></li>`).join('')}</ul>
</div></section>
<section class="section alt"><div class="wrap">
<div class="head"><div><p class="eyebrow">Formatul</p><h2 class="h-lg">Cum arată cele <em>trei zile</em></h2></div></div>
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
  const body = `${pagehead(e, { eyebrow: 'Contact', h1: 'Hai să <em>vorbim</em>', trail, lead: `Înscrieri, parteneriate, presă sau o întrebare despre ${esc(e.name)}: îți răspunde un om din echipă.` })}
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
<div class="formcard">${demoForm({ type: 'contact', site: e.key, submit: 'Trimite mesajul', okTitle: 'Mesaj trimis.', okText: 'Îți răspundem pe e-mail cât de repede putem.',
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

const PAGES = [['', 1.0], ['program/', 0.9], ['speakeri/', 0.8], ['inscriere/', 0.9], ['sponsori/', 0.7], ['despre/', 0.7], ['contact/', 0.5], ['en/', 0.8], ['en/register/', 0.7]];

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
- [English version](${e.prod}/en/): overview, prices and the ${e.next.year} waitlist in English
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
    pricing: { year: e.pricing.year, packages: e.pricing.packages.map((k) => ({ ...k, nameEn: e.en.packages[k.id].name, descEn: e.en.packages[k.id].desc })), early: e.pricing.early, corporate: e.pricing.corporate, benefits: e.pricing.benefits, expo: e.pricing.expo, deadline: e.pricing.deadline },
    days: e.days.map((d) => ({ label: d.label, date: d.date, sessions: d.sessions.map((s) => ({ start: s.start, end: s.end, kind: s.kind, title: s.title, place: s.place, minor: s.minor, sub: s.sub, themes: s.themes,
      moderators: s.mods.map((m) => `${m.name}${m.role ? ` (${m.role})` : ''}`), people: s.groups.flatMap((g) => g.people.map((p) => ({ group: g.label, name: p.name, role: p.role, talk: p.talk }))) })) })),
    speakers: e.speakers.map((s) => ({ name: s.name, role: s.role })),
    sponsors: e.sponsors.map((t) => ({ tier: t.tier, names: t.items.map((i) => i.name) })),
    team: e.team, faq: buildFaq(e), about: e.about,
    sisters: FAMILY.filter((f) => f.key !== e.key).map((f) => ({ name: f.short, when: f.when, path: f.path })),
  };
}

function favicon(e) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#ed1c26"/><text x="32" y="42" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="${e.short.length > 3 ? 22 : 26}" fill="#fff">${e.short}</text></svg>`;
}

export function renderEvent(e, today, news = []) {
  return {
    'index.html': home(e, 'ro', news), 'en/index.html': home(e, 'en', news), 'en/register/index.html': register(e, 'en'), 'program/index.html': program(e), 'speakeri/index.html': speakers(e), 'inscriere/index.html': register(e),
    'sponsori/index.html': sponsor(e), 'despre/index.html': about(e), 'contact/index.html': contact(e),
    'sitemap.xml': sitemap(e, today), 'robots.txt': robots(e), 'llms.txt': llms(e), 'knowledge.json': JSON.stringify(knowledge(e)),
    [`../assets/${e.key}/favicon.svg`]: favicon(e),
  };
}
