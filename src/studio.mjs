// Două instrumente demonstrative, folosite și în prezentare:
//   /studio/speaker/  un speaker nou → postare, story, card pe site și text LinkedIn, pe loc
//   /studio/oferta/   o companie și un pachet → ofertă de parteneriat pe o pagină, gata de salvat ca PDF
import { AUTHOR } from '../data/author.mjs';
import { SPONSOR_TIERS } from '../data/events.mjs';
import { esc, page, DEMO_ORIGIN } from './lib.mjs';

const HANDLES = { fif: 'foodintelforum', bfs: 'bucharestfoodsummit', tifs: 'timisoarafoodsummit' };
const TAGS = { fif: '#FoodIntelForum #agricultura #agrifood', bfs: '#BucharestFoodSummit #industriaalimentara #agribusiness', tifs: '#TimisoaraFoodSummit #Banat #agrifood' };

// Pentru ofertă: de ce merită sectorul companiei să fie în sală. Scrise scurt, pe limba lor.
const SECTORS = [
  ['banca', 'Bancă sau finanțare', 'În sală sunt fermierii și procesatorii care pregătesc investiții, alături de autoritățile care gestionează fondurile europene.'],
  ['retail', 'Retail', 'Întâlniți producătorii români pregătiți pentru listare și le gustați produsele chiar în pauzele dintre sesiuni.'],
  ['procesare', 'Procesare și producție alimentară', 'Vă prezentați produsele în fața retailerilor, a HoReCa și a distribuitorilor, în aceeași zi și în aceeași sală.'],
  ['tehnologie', 'Utilaje și tehnologie', 'Vorbiți direct cu fermierii și procesatorii care își modernizează anul acesta producția.'],
  ['energie', 'Energie', 'Costul energiei e una dintre temele mari ale industriei. Aici stau oamenii care decid investițiile în eficiență.'],
  ['logistica', 'Logistică și ambalaje', 'Drumul produsului de la fermă la raft e subiectul summitului. Compania voastră lucrează exact pe acest drum.'],
  ['altul', 'Alt domeniu', 'Ajungeți în fața conducerii companiilor din agricultură, procesare și retail, într-un singur loc.'],
];

function shell({ path, title, desc, body, script }) {
  return page({
    title, desc, canonical: `${DEMO_ORIGIN || 'http://localhost:3000'}${path}`, siteName: 'Familia FoodBiz – propunere 2027',
    ogImage: `${DEMO_ORIGIN}/og.jpg`, css: ['/css/studio.css'], scripts: [script], bodyClass: 'studio-body',
    body: `<script>if(location.search.includes('embed'))document.documentElement.classList.add('embed')</script>
<header class="st-top"><a href="/">← Prezentare</a><h1 class="st-title">${esc(title.split(' · ')[0])}</h1><a href="/detalii/">Toate paginile</a></header>
<main id="continut" class="st">${body}</main>`,
  });
}

function speakerStudio(events) {
  const data = Object.fromEntries(Object.values(events).map((e) => [e.key, {
    name: e.name, short: e.short, accent: e.accent, handle: HANDLES[e.key], tags: TAGS[e.key], city: e.city, when: e.next.when, year: e.next.year,
    edition: e.next.edition, domain: e.prod.replace('https://', ''), logo: `/assets/${e.key}/logo.webp`,
    speakers: e.speakers.filter((s) => s.img).map((s) => ({ n: s.name, r: s.role, i: `/assets/${e.key}/${s.img}`, t: e.profiles[s.id]?.s?.[0]?.title || '' })),
  }]));
  const body = `
<div class="sp">
<form class="sp-form" autocomplete="off">
  <label>Evenimentul<select name="ev">${['bfs', 'fif', 'tifs'].map((k) => `<option value="${k}">${esc(events[k].name)}</option>`).join('')}</select></label>
  <label>Pornește de la un speaker 2026<select name="pick"></select></label>
  <label>Nume<input name="n" required></label>
  <label>Funcția și compania<input name="r"></label>
  <label>Tema (opțional)<input name="t" placeholder="Despre ce vorbește"></label>
  <label class="file">Fotografie<input type="file" name="f" accept="image/*"><span>Încarcă o poză</span></label>
  <p class="note">Totul se generează în browser. Pe site, speakerul apare și pe pagina Speakeri și în asistent.</p>
</form>
<div class="sp-out">
  <figure class="pv"><div class="frame" data-w="1080" data-h="1350"><iframe title="Postare Instagram" data-kind="post"></iframe></div><figcaption>Postare 4:5</figcaption></figure>
  <figure class="pv"><div class="frame" data-w="1080" data-h="1920"><iframe title="Story Instagram" data-kind="story"></iframe></div><figcaption>Story 9:16</figcaption></figure>
  <div class="sp-side">
    <figure class="site-card"><ul class="speakers"><li class="speaker"><span class="ph"><img alt="" data-o="img"></span><span class="nm" data-o="n"></span><span class="rl" data-o="r"></span></li></ul><figcaption>Pe site</figcaption></figure>
    <figure class="li"><div class="li-box"><p data-o="li"></p></div><figcaption>LinkedIn <button type="button" data-copy>Copiază</button></figcaption></figure>
  </div>
</div>
</div>
<script type="application/json" id="st-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
  return shell({ path: '/studio/speaker/', title: 'Speaker nou · studio', desc: 'Demo: un speaker nou devine pe loc postare, story, card pe site și text pentru LinkedIn.', body, script: '/js/studio.js' });
}

function offerStudio(events) {
  const data = Object.fromEntries(Object.values(events).map((e) => [e.key, {
    name: e.name, short: e.short, accent: e.accent, city: e.city, when: e.next.when, year: e.next.year, edition: e.next.edition, editionNum: e.next.editionNum,
    last: { year: e.last.year, speakers: e.counts.speakers, days: e.counts.days, logos: e.counts.logos }, email: e.email, phone: e.phone, logo: `/assets/${e.key}/logo.webp`, photo: `/assets/${e.key}/${e.moments[0]}`,
    partners: e.sponsors.flatMap((t) => t.items).filter((x) => x.img).slice(0, 8).map((x) => ({ n: x.name, i: `/assets/${e.key}/${x.img}` })),
  }]));
  const body = `
<div class="of">
<form class="of-form" autocomplete="off">
  <label>Evenimentul<select name="ev">${['bfs', 'fif', 'tifs'].map((k) => `<option value="${k}">${esc(events[k].name)}</option>`).join('')}</select></label>
  <label>Compania<input name="co" value="Compania Exemplu" required></label>
  <label>Domeniul<select name="sec">${SECTORS.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></label>
  <label>Pachetul<select name="tier">${SPONSOR_TIERS.map((t, i) => `<option value="${i}"${i === 1 ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
  <label>În atenția (opțional)<input name="to" placeholder="Nume și funcție"></label>
  <div class="acts"><button type="button" class="btn btn-primary btn-sm" data-print>Salvează PDF</button><button type="button" class="btn btn-ghost btn-sm" data-lead>Adaugă în pipeline</button></div>
  <p class="note" data-done hidden>Adăugat. Îl vedeți în <a href="/pipeline/" target="_top">pipeline</a>.</p>
  <p class="note">Pachetele sunt o propunere; investiția se stabilește în discuție.</p>
</form>
<div class="of-out"><article class="doc" aria-live="polite"></article></div>
</div>
<script type="application/json" id="st-data">${JSON.stringify({ events: data, sectors: SECTORS, tiers: SPONSOR_TIERS, author: AUTHOR.name || '' }).replace(/</g, '\\u003c')}</script>`;
  return shell({ path: '/studio/oferta/', title: 'Ofertă pentru sponsor · studio', desc: 'Demo: o ofertă de parteneriat personalizată, pe o pagină, gata de salvat ca PDF.', body, script: '/js/studio.js' });
}

export async function render({ events }) {
  return {
    'studio/speaker/index.html': speakerStudio(events),
    'studio/oferta/index.html': offerStudio(events),
  };
}
