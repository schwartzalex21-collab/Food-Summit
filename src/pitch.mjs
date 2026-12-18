// Prezentarea pentru interviu (/): câteva ecrane curate, puțin text, totul demonstrat pe viu.
// Se navighează cu derularea, cu săgețile sau cu un telecomandă de prezentare (PageDown).
import { AUTHOR } from '../data/author.mjs';
import { esc, page, DEMO_ORIGIN } from './lib.mjs';

const MONTH = (e) => e.next.when.split(' ')[0];

export function pitch({ events }) {
  const list = ['bfs', 'fif', 'tifs'].map((k) => events[k]);
  const [fif, bfs, tifs] = ['fif', 'bfs', 'tifs'].map((k) => events[k]);
  const grid = ['bfs-09', 'bfs-08', 'bfs-07', 'bfs-06', 'bfs-05', 'reel', 'bfs-03', 'bfs-02', 'bfs-01'];
  const speakers = list.reduce((n, e) => n + e.counts.speakers, 0);
  const scenes = [];
  const scene = (id, title, html, cls = '') => scenes.push(`<section class="scene ${cls}" id="${id}" data-title="${esc(title)}">${html}</section>`);

  scene('start', 'Deschidere', `
<video class="film" src="/pitch/film.mp4" poster="/pitch/film.jpg" autoplay muted loop playsinline preload="auto"></video>
<div class="film-shade"></div>
<div class="sc-in start-in">
  <p class="kicker">O propunere pentru ediția 2027${AUTHOR.name ? ` · ${esc(AUTHOR.name)}` : ''}</p>
  <h1>Evenimentele voastre, <em>la fel de puternice</em> și online.</h1>
  <ul class="ev-row">${list.map((e) => `<li><span class="logo"><img src="/assets/${e.key}/logo.webp" alt="${esc(e.name)}" height="26"></span><small>${esc(MONTH(e))} 2027</small></li>`).join('')}<li><span class="logo"><img src="/assets/foodbiz/logo.webp" alt="FoodBiz" height="22"></span><small>zilnic</small></li></ul>
</div>
<p class="hint" aria-hidden="true">Derulează sau apasă ↓</p>`, 'dark');

  scene('inainte-dupa', 'Înainte și după', `
<div class="sc-in">
  <header class="sc-head"><h2>Același conținut, <em>o primă impresie nouă</em>.</h2><p>Speakerii, pozele și programul sunt ale voastre. Am lucrat la felul în care se văd.</p></header>
  <div class="ba-tabs" role="tablist" aria-label="Site">${list.map((e, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-ba="${e.key}">${esc(e.short)}</button>`).join('')}</div>
  <div class="ba" style="--p:50%">
    <img class="ba-new" src="/pitch/bfs-dupa.jpg" alt="Propunerea 2027" width="1440" height="900">
    <img class="ba-old" src="/pitch/bfs-inainte.jpg" alt="Site-ul de astăzi" width="1440" height="900">
    <span class="ba-tag l">Astăzi</span><span class="ba-tag r">2027</span>
    <span class="ba-line" aria-hidden="true"><i>⟷</i></span>
    <input type="range" min="0" max="100" value="50" aria-label="Compară înainte și după">
  </div>
  <p class="sc-act"><a class="btn btn-dark btn-sm" data-ba-open href="${bfs.path}/" target="_blank">Deschide site-ul</a></p>
</div>`);

  scene('speaker', 'Speaker nou', `
<div class="sc-in wide">
  <header class="sc-head"><h2>Un speaker nou, <em>gata de anunțat</em> în câteva secunde.</h2><p>Scrieți numele și funcția. Pagina de pe site, postarea și textul pentru LinkedIn se fac singure.</p></header>
  <iframe class="tool" src="/studio/speaker/?embed" title="Studioul de speakeri" loading="lazy"></iframe>
</div>`, 'soft');

  scene('oferta', 'Ofertă sponsor', `
<div class="sc-in wide">
  <header class="sc-head"><h2>O ofertă pentru sponsor, <em>personalizată pe loc</em>.</h2><p>Alegeți compania și pachetul. Oferta iese pe o pagină, cu cifrele ediției, gata de trimis.</p></header>
  <iframe class="tool" src="/studio/oferta/?embed" title="Oferte pentru sponsori" loading="lazy"></iframe>
</div>`);

  scene('asistent', 'Asistent', `
<div class="sc-in split">
  <header class="sc-head"><h2>Un asistent care știe <em>programul pe de rost</em>.</h2><p>Răspunde vizitatorilor oricând, doar din datele evenimentului. Nu inventează.</p></header>
  <div class="chat" data-kb="${bfs.path}/knowledge.json">
    <div class="chat-top"><img src="/assets/bfs/logo.webp" alt="" height="20"><span>Asistentul ${esc(bfs.name)}</span></div>
    <div class="chat-log" aria-live="polite"><div class="b a">Bună! Cu ce vă pot ajuta despre ${esc(bfs.short)}?</div></div>
    <div class="chat-chips">${['Ce s-a discutat în prima zi?', 'Cine a moderat?', 'Cât costă 5 bilete?', 'Unde are loc?'].map((q) => `<button type="button">${esc(q)}</button>`).join('')}</div>
    <form class="chat-form"><input aria-label="Întrebarea" placeholder="Întrebați orice despre eveniment" autocomplete="off"><button aria-label="Trimite">↑</button></form>
  </div>
</div>`, 'soft');

  scene('social', 'Social media', `
<div class="sc-in split">
  <header class="sc-head"><h2>Conturi active <em>din prima zi</em>.</h2><p>Patru săptămâni de postări și reel-uri pregătite pentru fiecare eveniment, din aceleași date ca site-ul.</p><p class="sc-act"><a class="btn btn-dark btn-sm" href="/marketing/">Vezi toate postările</a></p></header>
  <div class="devices">
    <div class="phone"><div class="ig"><div class="ig-head"><img src="/assets/bfs/logo.webp" alt="" height="18"><b>bucharestfoodsummit</b></div><div class="ig-grid">${grid.map((id) => `<img src="${id === 'reel' ? '/marketing/reels/bfs.jpg' : `/marketing/thumbs/${id}.jpg`}" alt="" loading="lazy" width="180" height="240">`).join('')}${grid.map((id) => `<img src="${id === 'reel' ? '/marketing/reels/bfs.jpg' : `/marketing/thumbs/${id}.jpg`}" alt="" loading="lazy" width="180" height="240" aria-hidden="true">`).join('')}</div></div></div>
    <video class="reel" src="/marketing/reels/fif.mp4" poster="/marketing/reels/fif.jpg" muted loop playsinline preload="none"></video>
    <video class="reel" src="/marketing/reels/tifs.mp4" poster="/marketing/reels/tifs.jpg" muted loop playsinline preload="none"></video>
  </div>
</div>`);

  scene('plan', 'Primele 90 de zile', `
<div class="sc-in">
  <header class="sc-head"><h2>Primele <em>90 de zile</em>.</h2></header>
  <ol class="steps">
    <li><span>Luna 1</span><b>Site-urile 2027 online</b><p>Cu lista de așteptare deschisă pentru toate cele trei evenimente.</p></li>
    <li><span>Luna 2</span><b>Instagram și LinkedIn active</b><p>După calendar, cu speakerii și partenerii anunțați pe rând.</p></li>
    <li><span>Luna 3</span><b>Primele oferte la sponsori</b><p>Trimise din generator și urmărite în pipeline, până la semnare.</p></li>
  </ol>
  <div class="end">
    <div class="qr" data-qr="${esc(DEMO_ORIGIN ? `${DEMO_ORIGIN}/` : '')}" aria-label="Cod QR pentru demo"></div>
    <div><b>Deschideți demo-ul pe telefon</b><p class="url" data-url></p><p class="small">${speakers} de speakeri, 3 site-uri și o revistă, construite din conținutul vostru.</p><p class="sc-act"><a class="link" href="/detalii/">Toate paginile proiectului</a></p></div>
  </div>
</div>`, 'soft');

  const body = `<main id="continut" class="pitch">
<a class="pitch-all" href="/detalii/">Toate paginile</a>
${scenes.join('\n')}
<nav class="dots" aria-label="Ecrane"></nav>
<p class="counter" aria-hidden="true"></p>
</main>`;

  return page({
    title: 'Familia FoodBiz 2027 · propunere',
    desc: 'Propunere 2027 pentru FIF, Bucharest Food Summit, Timișoara Food Summit și FoodBiz: site-uri noi, automatizări, asistent și social media.',
    canonical: `${DEMO_ORIGIN || 'http://localhost:3000'}/`, siteName: 'Familia FoodBiz – propunere 2027',
    ogImage: `${DEMO_ORIGIN}/og.jpg`, css: ['/css/pitch.css'], scripts: ['/js/assistant-engine.js', '/js/qr.js', '/js/pitch.js'],
    body, bodyClass: 'pitch-body',
  });
}
