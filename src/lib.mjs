// Utilitare comune pentru generatorul de pagini: escape, layout, date structurate.
import { FAMILY } from '../data/events.mjs';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slug = (s) => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const jsonld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
export const eur = (n) => new Intl.NumberFormat('ro-RO').format(n) + ' €';

const MONTHS = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];
export const roDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

export const DEMO_NOTE = 'Concept de redesign';
// Adresa publică a demo-ului (pentru imaginile de share). Pe Vercel se completează singură.
export const DEMO_ORIGIN = process.env.DEMO_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');

/** Bara de sus care leagă cele patru proprietăți între ele (astăzi nu se leagă aproape deloc). */
export function familyBar(current) {
  return `<div class="family"><div class="wrap"><a class="note" href="/" title="Înapoi la prezentarea conceptului"><i></i>${DEMO_NOTE} · demo neoficial</a>${FAMILY.map((f) =>
    `<a href="${f.path}"${f.key === current ? ' aria-current="true"' : ''}>${esc(f.short)}</a>`).join('')}</div></div>`;
}

// Eticheta de concept stă acum în banda de sus (familyBar), pe fiecare pagină.
export function conceptPill() { return ''; }

/**
 * Scheletul HTML al oricărei pagini.
 * `canonical` arată spre domeniul de producție: pe demo, indexarea e oprită din antetul HTTP (vercel.json).
 */
export function page({ title, desc, canonical, ogImage, ogType = 'website', siteName, accent, css = [], scripts = [], body, ld = [], bodyClass = '', favicon = '/favicon.svg', preloadImg, lang = 'ro', alternates = [] }) {
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
${alternates.map((a) => `<link rel="alternate" hreflang="${a.lang}" href="${esc(a.href)}">`).join('\n')}
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta property="og:locale" content="${lang === 'en' ? 'en_GB' : 'ro_RO'}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(siteName)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<script>document.documentElement.className = 'js';</script>
<link rel="icon" href="${favicon}" type="image/svg+xml">
<link rel="preload" href="/fonts/archivo-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
${preloadImg ? `<link rel="preload" as="image" href="${preloadImg}" fetchpriority="high">` : ''}
<link rel="stylesheet" href="/css/main.css">
${css.map((c) => `<link rel="stylesheet" href="${c}">`).join('\n')}
${accent ? `<style>:root{--accent:${accent}}</style>` : ''}
${ld.map(jsonld).join('\n')}
</head>
<body class="${bodyClass}">
<a class="skip" href="#continut">${lang === 'en' ? 'Skip to content' : 'Sari la conținut'}</a>
${body}
${scripts.map((x) => `<script src="${x}" defer></script>`).join('\n')}
<script src="/js/site.js" defer></script>
</body>
</html>
`;
}

export function crumbs(items) {
  return `<nav aria-label="Ești aici"><ol class="crumbs">${items.map((i) => `<li>${i.href ? `<a href="${i.href}">${esc(i.name)}</a>` : esc(i.name)}</li>`).join('')}</ol></nav>`;
}

export function breadcrumbLd(items, prod) {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map((i, n) => ({ '@type': 'ListItem', position: n + 1, name: i.name, item: prod + (i.prodPath ?? '/') })),
  };
}

export function faqLd(faq) {
  return {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function faqHtml(faq) {
  return `<div class="faq">${faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>`;
}

/** Formular demonstrativ: salvează lead-ul local (vezi /pipeline/) și arată confirmarea. Nu trimite date nicăieri. */
export function demoForm({ type, site, fields, submit, okTitle, okText, cls = 'form' }) {
  return `<form class="${cls}" data-lead="${type}" data-site="${site}" novalidate>
${fields}
<div class="full"><button class="btn btn-primary arrow" type="submit">${esc(submit)}</button></div>
<p class="form-note full">Formular demonstrativ: datele rămân în acest browser și nu sunt trimise nicăieri.</p>
</form>
<div class="form-ok" role="status" aria-live="polite"><h3>${esc(okTitle)}</h3><p>${esc(okText)}</p></div>`;
}

export const field = (name, label, { type = 'text', required = true, full = false, ac = '', ph = '' } = {}) =>
  `<div class="field${full ? ' full' : ''}"><label for="f-${name}">${esc(label)}${required ? ' *' : ''}</label>${
    type === 'textarea'
      ? `<textarea id="f-${name}" name="${name}"${required ? ' required' : ''} placeholder="${esc(ph)}"></textarea>`
      : `<input id="f-${name}" name="${name}" type="${type}"${required ? ' required' : ''}${ac ? ` autocomplete="${ac}"` : ''} placeholder="${esc(ph)}">`
  }</div>`;

export const select = (name, label, options, { full = false } = {}) =>
  `<div class="field${full ? ' full' : ''}"><label for="f-${name}">${esc(label)}</label><select id="f-${name}" name="${name}">${options.map((o) => `<option>${esc(o)}</option>`).join('')}</select></div>`;

export const consent = () =>
  `<label class="consent full"><input type="checkbox" name="gdpr" required><span>Sunt de acord să fiu contactat(ă) în legătură cu această solicitare. Datele sunt folosite doar în acest scop.</span></label>`;
