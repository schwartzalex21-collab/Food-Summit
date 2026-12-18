// Pagina de prezentare a conceptului (/) și pipeline-ul demonstrativ de lead-uri (/pipeline/).
import { AUTHOR } from '../data/author.mjs';
import { esc, page, DEMO_ORIGIN } from './lib.mjs';
import { pitch } from './pitch.mjs';

const BEFORE_AFTER = [
  ['Ediția curentă', 'Edițiile 2026 au trecut, dar site-urile afișează încă „SOLD OUT” și nu spun nimic despre 2027.', 'Ediția 2027 e în prim-plan, cu listă de așteptare pe fiecare pagină. 2026 devine dovada.'],
  ['Înscriere', 'Bilete de 495–1.795 € + TVA, vândute fără formular: înscrierea se face pe e-mail.', 'Calculator de preț cu reduceri, formular de înscriere și fiecare cerere într-un pipeline.'],
  ['Date corecte', 'Descrierea din Google a BFS spune „09-11 octombrie 2024”. Paginile de înscriere pomenesc zile din alte ediții.', 'O singură sursă de date: schimbi o dată, se actualizează în pagini, în schema și în asistentul AI.'],
  ['SEO de bază', 'Pagini declarate în engleză, fără meta description (FIF, TiFS), fără H1 sau cu patru H1.', 'Limba română declarată, titlu și descriere unice, un singur H1, adrese permanente (/program/, nu /program-2026/).'],
  ['Imagini', 'La FIF, 61 din 76 de imagini nu au text alternativ. Imaginea de share este banda „sold out”, 300×63 px.', 'Text alternativ la toate imaginile, format WebP, dimensiuni declarate, imagine de share 1200×630.'],
  ['GEO (motoare AI)', 'Niciun Event, Person sau FAQ în date structurate. Fără llms.txt. Speakerii BFS sunt doar poze: 132 de cuvinte pe homepage.', 'Event, Person, FAQPage și Breadcrumb pe fiecare site, llms.txt, text real pentru fiecare speaker și sesiune.'],
  ['Viteză', 'Între 9 și 20 de scripturi și 13–19 fișiere CSS pe pagină, plus jQuery și un page builder.', 'Un fișier CSS și unul JavaScript, fără biblioteci externe, fonturi găzduite local.'],
  ['Familia', 'Cele patru site-uri abia se leagă între ele. Bannerul FIF din antetul FoodBiz este o imagine ruptă.', 'Bară comună pe toate site-urile și un hub de evenimente în revistă, care trimite cititorii spre bilete.'],
];

function shell({ title, desc, body, path }) {
  return page({
    title, desc, canonical: `${DEMO_ORIGIN || 'http://localhost:3000'}${path}`, siteName: 'Familia FoodBiz – concept de redesign',
    ogImage: `${DEMO_ORIGIN}/og.jpg`, css: ['/css/foodbiz.css'], body: `<main id="continut">${body}</main>`,
  });
}

function hub({ events }) {
  const list = Object.values(events);
  const speakers = list.reduce((n, e) => n + e.counts.speakers, 0);
  const sites = [
    ...list.map((e) => ({ href: `${e.path}/`, img: `/assets/${e.key}/${e.heroImg}`, small: `${e.next.when} · ${e.city}`, name: e.name, text: '9 pagini: acasă, program, speakeri, înscriere, sponsori, despre, contact, plus acasă și înscriere în engleză' })),
    { href: '/foodbiz/', img: `/assets/fif/gallery/02.webp`, small: 'zilnic · online', name: 'Revista FoodBiz', text: '3 pagini: homepage, șablon de articol, hub de evenimente' },
  ];
  const body = `
<section class="hero inset" style="margin-top:12px">
<div class="hero-bg"><img src="/assets/fif/gallery/12.webp" alt="" width="1600" height="1067" fetchpriority="high"></div>
<div class="hero-in">
<div class="pills"><span class="pill"><i></i>Concept de redesign · neoficial</span>${AUTHOR.name ? `<span class="pill">${esc(AUTHOR.name)}</span>` : ''}</div>
<h1 class="h-xl" style="max-width:none">Patru site&#8209;uri.<br><em>Un singur</em> sistem.</h1>
<p class="lead">Food Intel Forum, Bucharest Food Summit, Timișoara Food Summit și FoodBiz, refăcute de la zero din conținutul lor actual: design nou, SEO și GEO, formulare de vânzare și un asistent AI care știe programul pe de rost.</p>
<div class="hero-cta"><a class="btn btn-primary arrow" href="#site-uri">Începe turul</a><a class="link" href="#inainte-dupa">Ce s-a schimbat</a></div>
</div>
</section>

<section class="section tight" aria-label="Conceptul în cifre"><div class="wrap"><div class="stats rv">
<div class="stat"><b>${list.length * 9 + 3}</b><span>pagini construite</span><small>pe 4 site-uri</small></div>
<div class="stat"><b>${speakers}</b><span>profiluri de speaker</span><small>preluate automat, cu nume și funcție</small></div>
<div class="stat"><b>1</b><span>sursă de date</span><small>pentru pagini, schema și asistentul AI</small></div>
<div class="stat"><b>0</b><span>biblioteci externe</span><small>un CSS, două fișiere JavaScript</small></div>
</div></div></section>

<section class="section" id="site-uri"><div class="wrap">
<div class="head"><div><p class="eyebrow">Turul</p><h2 class="h-lg">Cele patru <em>site-uri</em></h2><p class="lead" style="margin-top:12px">Același schelet și același sistem de design. Fiecare își păstrează logoul, roșul și propria culoare de accent.</p></div></div>
<div class="evgrid" style="grid-template-columns:repeat(2,1fr)">${sites.map((s) => `<a class="ev" href="${s.href}" style="min-height:300px"><img src="${s.img}" alt="" width="1600" height="1067" loading="lazy"><small>${esc(s.small)}</small><b>${esc(s.name)}</b><span>${esc(s.text)}</span></a>`).join('')}</div>
</div></section>

<section class="section alt" id="roluri"><div class="wrap">
<div class="head"><div><p class="eyebrow">Trei roluri, același proiect</p><h2 class="h-lg">Ce arată <em>fiecare</em> parte</h2></div></div>
<div class="cards">
<article class="card"><span class="num">Sales</span><h3>De la „scrieți-ne un e-mail” la pipeline</h3><ul class="ticks"><li><a href="${list[1].path}/sponsori/">Pagina „Devino sponsor”</a> cu niveluri și cerere de ofertă</li><li><a href="${list[0].path}/inscriere/">Calculator de preț</a> cu reduceri de companie</li><li><a href="/pipeline/">Pipeline de lead-uri</a>: fiecare formular devine o oportunitate</li></ul></article>
<article class="card"><span class="num">Marketing</span><h3>Revista aduce audiența, evenimentele o transformă în bilete</h3><ul class="ticks"><li><a href="/marketing/">Pachetul social media</a>: audit, postări, reel-uri și calendar</li><li><a href="/plan-seo-geo/">Planul SEO + GEO pe 90 de zile</a></li><li><a href="/foodbiz/">FoodBiz</a> cu hub de evenimente și newsletter</li></ul></article>
<article class="card"><span class="num">AI specialist</span><h3>Conținutul devine date, datele devin asistent</h3><ul class="ticks"><li><a href="${list[1].path}/#asistent">Asistentul evenimentului</a>, testat automat pe peste 1.100 de întrebări</li><li>Extragere automată din site-urile actuale (scripts/extract.py)</li><li>llms.txt și date structurate, ca asistenții AI să citeze corect</li></ul></article>
</div></div></section>

<section class="section" id="inainte-dupa"><div class="wrap">
<div class="head"><div><p class="eyebrow">Înainte și după</p><h2 class="h-lg">Ce am găsit și ce am <em>schimbat</em></h2><p class="lead" style="margin-top:12px">Toate observațiile din coloana „Astăzi” sunt verificate pe site-urile live, la 17 decembrie 2026.</p></div></div>
<div class="ba">${BEFORE_AFTER.map(([k, a, b]) => `<div class="ba-row"><h3>${esc(k)}</h3><p><span>Astăzi</span>${esc(a)}</p><p class="new"><span>În concept</span>${esc(b)}</p></div>`).join('')}</div>
</div></section>

<section class="cta inset rv" style="margin-bottom:12px"><div class="split top">
<div><p class="eyebrow">Cum e construit</p><h2 class="h-lg">Ușor de <em>preluat</em> de oricine din echipă</h2>
<p class="lead" style="margin-top:14px">Un singur depozit de cod. Conținutul stă în fișiere de date; paginile se generează din ele în câteva secunde și se publică pe Vercel la fiecare modificare.</p></div>
<ul class="ticks" style="color:#e6e6e8"><li>Conținutul vine automat din site-urile actuale</li><li>Când se anunță data 2027, se schimbă într-un singur loc</li><li>Paginile sunt HTML simplu: se încarcă repede și sunt citite ușor de Google și de asistenții AI</li><li>Formularele sunt pregătite pentru legarea la un CRM sau la e-mail</li><li>Demo-ul nu este indexat: site-urile oficiale rămân singura sursă pentru Google</li></ul>
</div></section>

<footer class="footer" style="padding:40px 0 64px"><div class="wrap"><div class="legal" style="margin-top:0"><span>Concept de redesign${AUTHOR.name ? ` realizat de ${esc(AUTHOR.name)}` : ''}. Neoficial; mărcile, textele și imaginile aparțin organizatorilor.</span><span><a href="/marketing/">Marketing social</a> · <a href="/plan-seo-geo/">Plan SEO + GEO</a> · <a href="/pipeline/">Pipeline</a></span></div></div></footer>
<style>
.ba{border-top:1px solid var(--ink)}
.ba-row{display:grid;grid-template-columns:200px 1fr 1fr;gap:28px;padding:22px 0;border-bottom:1px solid var(--line)}
.ba-row h3{font-size:19px}
.ba-row p{margin:0;color:var(--ink-2)}
.ba-row p span{display:block;font-size:14px;font-weight:500;color:var(--muted);margin-bottom:4px}
.ba-row p.new{color:var(--ink);font-weight:500}
.ba-row p.new span{color:var(--accent)}
@media(max-width:820px){.ba-row{grid-template-columns:1fr;gap:10px}.evgrid{grid-template-columns:1fr!important}}
</style>`;
  return shell({ path: '/detalii/', title: 'Toate paginile proiectului – concept de redesign', desc: 'Concept de redesign pentru Food Intel Forum, Bucharest Food Summit, Timișoara Food Summit și FoodBiz: design, SEO și GEO, vânzări și asistent AI.', body });
}

function pipeline() {
  const body = `
<section class="pagehead"><div class="wrap">
<nav aria-label="Ești aici"><ol class="crumbs"><li><a href="/">Prezentare</a></li><li>Pipeline</li></ol></nav>
<p class="eyebrow">Demo pentru vânzări</p>
<h1>Fiecare formular devine o <em>oportunitate</em></h1>
<p class="lead">Aici ajung cererile trimise din site-uri: liste de așteptare, înscrieri, cereri de sponsorizare, mesaje. În demo sunt păstrate doar în acest browser; în producție merg într-un CRM sau pe e-mail.</p>
</div></section>
<section class="section tight" aria-label="Totaluri"><div class="wrap"><div class="stats">
<div class="stat"><b data-k="total">0</b><span>lead-uri</span><small>în acest browser</small></div>
<div class="stat"><b data-k="sponsor">0</b><span>cereri de sponsorizare</span><small>cele mai valoroase</small></div>
<div class="stat"><b data-k="register">0</b><span>înscrieri și liste de așteptare</span><small>bilete potențiale</small></div>
<div class="stat"><b data-k="other">0</b><span>mesaje și abonări</span><small>contact, newsletter</small></div>
</div></div></section>
<section class="section"><div class="wrap">
<div class="head"><div><h2 class="h-lg">Lead-uri primite</h2><p class="muted" style="margin-top:8px">Completează un formular pe oricare site și revino aici.</p></div>
<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" type="button" data-seed>Încarcă exemple fictive</button><button class="btn btn-ghost btn-sm" type="button" data-clear>Golește</button></div></div>
<div style="overflow-x:auto"><table class="leads"><thead><tr><th>Când</th><th>Site</th><th>Tip</th><th>Persoană</th><th>Companie</th><th>Interes</th><th>Următorul pas</th></tr></thead><tbody></tbody></table></div>
<p class="muted" data-empty style="padding:28px 0">Niciun lead încă.</p>
</div></section>
<footer class="footer" style="padding:40px 0 64px"><div class="wrap"><div class="legal" style="margin-top:0"><span>Demo: datele nu părăsesc acest browser.</span><span><a href="/">Înapoi la prezentare</a></span></div></div></footer>
<style>
.leads{width:100%;border-collapse:collapse;font-size:15.5px;min-width:820px}
.leads th{text-align:left;font-size:14px;font-weight:500;color:var(--muted);padding:12px 14px;border-bottom:1px solid var(--ink)}
.leads td{padding:14px;border-bottom:1px solid var(--line);vertical-align:top}
.leads td small{display:block;color:var(--muted)}
.leads .pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12.5px;font-weight:800;background:var(--paper-2)}
.leads .pill.sponsor{background:#ffe1e3;color:#8f0d15}.leads .pill.register,.leads .pill.waitlist{background:#e3f3e7;color:#1c5a2b}
</style>
<script src="/js/pipeline.js" defer></script>`;
  return shell({ path: '/pipeline/', title: 'Pipeline de lead-uri – demo', desc: 'Demo: cererile trimise din formularele site-urilor, adunate într-un singur loc.', body });
}

export async function render(ctx) {
  return {
    'index.html': pitch(ctx),
    'detalii/index.html': hub(ctx),
    'pipeline/index.html': pipeline(),
    'favicon.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#14100d"/><circle cx="32" cy="32" r="12" fill="#ed1c26"/></svg>',
  };
}
