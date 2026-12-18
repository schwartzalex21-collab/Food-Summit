// Pachetul de marketing social: audit, postări gata făcute (Instagram), reel-uri, calendar, LinkedIn.
// Postările se generează din aceleași date ca site-urile; scripts/render-social.mjs le transformă în imagini.
import { esc, page, DEMO_ORIGIN } from './lib.mjs';

const START = '2027-01-11'; // prima zi a calendarului propus (o luni)
const AUDIT_DATE = '18 decembrie 2026';

const ACCOUNTS = {
  fif: { handle: 'foodintelforum', exists: false, persona: 'fermier', picks: ['marius-badea', 'alexandru-baciu'], tags: ['FoodIntelForum', 'agricultura', 'fermieri', 'agrifood', 'Romania'] },
  bfs: { handle: 'bucharestfoodsummit', exists: true, persona: 'retailer', picks: ['ionut-ardeleanu', 'daniel-constantin'], tags: ['BucharestFoodSummit', 'industriaalimentara', 'agribusiness', 'retail', 'Romania'] },
  tifs: { handle: 'timisoarafoodsummit', exists: false, persona: 'procesator', picks: ['goran-panici', 'flavius-serb'], tags: ['TimisoaraFoodSummit', 'Timisoara', 'Banat', 'agrifood', 'industriaalimentara'] },
  foodbiz: { handle: 'foodbiz.ro', exists: false, tags: ['FoodBiz', 'industriaalimentara', 'agrifood', 'stiri'] },
};

// Ce am găsit pe canalele lor (verificat fără cont, la AUDIT_DATE).
const AUDIT = [
  { key: 'fif', site: 'Doar YouTube', ig: ['no', '@foodintelforum nu există'], fb: ['no', 'Nicio pagină la adresa evidentă'], li: ['ok', '„FOOD INTEL Forum”, 48 de urmăritori'], yt: ['warn', '„#RomâniaFuncționează”: 59 de clipuri, 98 de abonați'] },
  { key: 'bfs', site: 'Doar Facebook', ig: ['warn', '@bucharestfoodsummit există, dar site-ul nu trimite spre el'], fb: ['ok', '„Bucharest Food Summit”, legată de pe site'], li: ['no', 'Nicio pagină de companie găsită'], yt: ['warn', 'Același canal, nelegat de pe site'] },
  { key: 'tifs', site: 'Niciun canal propriu', ig: ['no', '@timisoarafoodsummit nu există'], fb: ['warn', '„Timișoara Food Summit” există, dar site-ul nu trimite spre ea'], li: ['no', 'Nicio pagină de companie găsită'], yt: ['no', 'Nelegat'] },
  { key: 'foodbiz', site: 'Doar Facebook', ig: ['no', '@foodbiz.ro nu există'], fb: ['ok', '„Food Biz”, legată de pe site'], li: ['no', 'linkedin.com/company/foodbiz e altă firmă'], yt: ['no', 'Nelegat'] },
];

const em = (s) => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>');
const plain = (s) => String(s).replace(/\*/g, '');
const de = (n, word) => `${n} ${n >= 20 && !(n % 100 >= 1 && n % 100 <= 19) ? 'de ' : ''}${word}`;
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const plural = { fermier: 'fermieri', procesator: 'procesatori', retailer: 'retaileri', horeca: 'HoReCa', finantator: 'finanțatori', institutie: 'autorități și universități' };
const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const DAYS = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(`${s}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const longDate = (s) => { const d = new Date(`${s}T12:00:00Z`); return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
const roShort = (s) => { const [y, m, d] = s.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

const lowRes = (e, img) => (e.gallery.find((g) => g.img === img)?.h || 0) < 700;
const photoLayer = (e, img, pos) => (lowRes(e, img)
  ? `<div class="pic"><img src="/assets/${e.key}/${img}" style="object-position:${pos || 'center'}" alt=""></div>`
  : `<img class="bg" src="/assets/${e.key}/${img}" style="object-position:${pos || 'center'}" alt=""><div class="shade"></div>`);
const photoCls = (e, img) => (lowRes(e, img) ? 'photo framed' : 'photo');
const logoOf = (key) => `/assets/${key}/logo.webp`;
const top = (key, tag, cls = '') => `<div class="top"><span class="logo"><img src="${logoOf(key)}" alt=""></span>${tag ? `<span class="tag ${cls}">${esc(tag)}</span>` : ''}</div>`;
const bottom = (handle, cta) => `<div class="bottom">${cta ? `<span class="cta">${esc(cta)}</span>` : '<span></span>'}<span class="handle">@${esc(handle)}</span></div>`;

/** Cele 8 postări + 1 reel ale unui eveniment, în ordinea publicării. */
function eventItems(e) {
  const a = ACCOUNTS[e.key];
  const pick = (i) => e.speakers.find((s) => s.id === a.picks[i]) || e.speakers[i];
  const firstSession = (s) => e.profiles[s.id]?.s?.[0]?.title || '';
  const promise = e.promise.alt[0];
  const persona = e.personas.find((p) => p.id === a.persona) || e.personas[0];
  const logos = e.sponsors.flatMap((t) => t.items).filter((x) => x.img).slice(0, 9);
  const tags = a.tags;
  const nx = e.next; const ls = e.last;
  const spk = (s, n) => ({
    type: 'speaker', goal: 'Notorietate', title: `Speaker: ${s.name}`,
    html: `<div class="post speaker">${top(e.key, `Pe scena ${e.short} ${ls.year}`)}
<div class="face"><img src="/assets/${e.key}/${s.img}" alt=""></div>
<h1>${esc(s.name)}</h1><p class="role">${esc(s.role)}</p>${firstSession(s) ? `<q>${esc(firstSession(s))}</q>` : ''}
${bottom(a.handle, n === 0 ? 'Cine urcă pe scenă în 2027?' : '')}</div>`,
    caption: `${s.name} (${s.role}) a fost pe scena ${e.name} ${ls.year}${firstSession(s) ? `, în sesiunea „${firstSession(s)}”` : ''}.\n\nPregătim acum ediția ${nx.edition}. Vrei să afli primul cine urcă pe scenă în ${nx.year}? Intră pe lista de așteptare, linkul e în bio.`,
  });
  return [
    { type: 'photo', goal: 'Lista de așteptare', title: 'Promisiunea ediției 2027',
      html: `<div class="post ${photoCls(e, e.heroImg)}">${lowRes(e, e.heroImg) ? '' : photoLayer(e, e.heroImg, e.heroPos)}
${top(e.key, `Ediția ${nx.edition} · ${nx.when}`)}${lowRes(e, e.heroImg) ? photoLayer(e, e.heroImg, e.heroPos) : ''}
<div class="body"><p class="kick">${esc(e.city)} · ${nx.year}</p><h1>${em(promise)}</h1></div>
${bottom(a.handle, 'Lista de așteptare · link în bio')}</div>`,
      caption: `${plain(promise)}\n\nEdiția ${nx.edition} a ${e.name} vine în ${nx.when}, la ${e.city}. Data exactă o anunțăm curând. Până atunci, cine intră pe lista de așteptare află primul, linkul e în bio.` },
    { type: 'stat', goal: 'Notorietate', title: `Ediția ${ls.year} în cifre`,
      html: `<div class="post stat">${top(e.key, `Ediția ${ls.edition} · ${ls.year}`, 'dark')}
<div class="pic"><img src="/assets/${e.key}/${e.moments[0]}" alt=""></div>
<div class="big"><b>${e.counts.speakers}</b><span>${e.counts.speakers >= 20 ? 'de ' : ''}speakeri<em>pe scenă</em></span></div>
<div class="row3"><div><b>${e.counts.days}</b><span>zile de dezbateri</span></div><div><b>${e.counts.logos}</b><span>parteneri</span></div><div><b>${ls.editionNum}</b><span>ediții până acum</span></div></div>
${bottom(a.handle)}</div>`,
      caption: `Ediția ${ls.edition}, pe scurt: ${de(e.counts.speakers, 'speakeri')}, ${e.counts.days} zile de dezbateri și ${de(e.counts.logos, 'parteneri')}. Mulțumim tuturor celor care au fost în sală la ${ls.venueShort}.\n\nUrmătoarea oprire: ${nx.when}.` },
    spk(pick(0), 0),
    { type: 'reel', goal: 'Notorietate', title: `${ls.year} în 13 secunde`, reel: true,
      caption: `${e.name} ${ls.year}, în 13 secunde. Ne vedem în ${nx.when}.\n\n(Sunetul se alege din biblioteca Instagram la publicare.)` },
    { type: 'persona', goal: 'Lista de așteptare', title: `Profil: ${persona.ro}`,
      html: `<div class="post persona">${top(e.key, `${e.short} ${nx.year}`)}
<h1>Ești <em>${esc(lower(persona.ro))}</em>?</h1><p class="gain">${esc(persona.gain)}</p>
<p class="also">${e.short} e și pentru ${e.personas.filter((p) => p.id !== persona.id).map((p) => plural[p.id] || lower(p.ro)).join(', ')}.</p>
${bottom(a.handle, 'Vezi ce câștigi · link în bio')}</div>`,
      caption: `Ești ${lower(persona.ro)}? ${persona.gain}\n\nPe site găsești, pentru fiecare profil de participant, ce câștigi concret la ${e.short}. Linkul e în bio.` },
    { type: 'themes', goal: 'Implicare', title: 'Temele ediției',
      html: `<div class="post themes">${top(e.key, `Ediția ${ls.year}`, 'line')}
<h1>Despre ce a vorbit <em>sala</em></h1><ol>${e.themes.slice(0, 4).map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
${bottom(a.handle, `Ce temă vrei în ${nx.year}?`)}</div>`,
      caption: `Temele care au umplut sala în ${ls.year}: ${e.themes.slice(0, 4).map(lower).join(', ')}.\n\nCe subiect vrei să deschidă ediția ${nx.year}? Scrie-ne în comentarii: citim tot și ținem cont la program.` },
    spk(pick(1), 1),
    { type: 'logos', goal: 'Sponsori', title: 'Mulțumim partenerilor',
      html: `<div class="post logos">${top(e.key, `Ediția ${ls.year}`, 'line')}
<h1>Mulțumim, <em>parteneri</em></h1><div class="grid">${logos.map((l) => `<div><img src="/assets/${e.key}/${l.img}" alt=""></div>`).join('')}</div>
${bottom(a.handle, `Devino partener ${nx.year}`)}</div>`,
      caption: `Ediția ${ls.year} nu s-ar fi întâmplat fără partenerii noștri. Mulțumim: ${logos.slice(0, 6).map((l) => l.name).join(', ')} și tuturor celorlalți.\n\nVrei să fii alături de noi în ${nx.year}? Oferta de parteneriat e pe site, la „Devino sponsor”.` },
    { type: 'wait', goal: 'Lista de așteptare', title: 'Lista de așteptare 2027',
      html: `<div class="post wait">${top(e.key, nx.note ? 'Ediție aniversară' : `Ediția ${nx.edition}`, 'red')}
<div class="pic"><img src="/assets/${e.key}/${e.moments[2] || e.moments[1]}" alt=""></div>
<h1>Ne vedem în <em>${esc(nx.when)}</em></h1><p class="sub">${esc(e.city)} · Ediția ${esc(nx.edition)}${nx.note ? ` · ${esc(nx.note.replace(/^Ediție aniversară:\s*/, ''))}` : ''}</p>
${bottom(a.handle, 'Intră pe lista de așteptare')}</div>`,
      caption: `Ediția ${nx.edition}, ${nx.when}, ${e.city}.${nx.note ? ` ${nx.note}` : ''} Înscrierile se deschid în curând, iar cei de pe listă află primii, înaintea anunțului public. Linkul e în bio.` },
  ].map((it, i) => ({ ...it, id: `${e.key}-${String(i + 1).padStart(2, '0')}`, account: e.key, tags }));
}

/** Cadrele reel-ului unui eveniment (1080×1920). */
function reelScenes(e) {
  const a = ACCOUNTS[e.key];
  const faces = a.picks.map((id) => e.speakers.find((s) => s.id === id)).filter(Boolean);
  const third = e.speakers.find((s) => !a.picks.includes(s.id));
  if (third) faces.push(third);
  return [
    `<div class="post tall ${photoCls(e, e.heroImg)}">${lowRes(e, e.heroImg) ? '' : photoLayer(e, e.heroImg, e.heroPos)}${top(e.key, `${e.short} ${e.last.year}`)}${lowRes(e, e.heroImg) ? photoLayer(e, e.heroImg, e.heroPos) : ''}<div class="body"><h1>${em(e.promise.alt[0])}</h1></div></div>`,
    `<div class="post tall stat">${top(e.key, `Ediția ${e.last.edition}`, 'dark')}<div class="big" style="margin-top:auto"><b>${e.counts.speakers}</b><span>${e.counts.speakers >= 20 ? 'de ' : ''}speakeri<em>pe scenă</em></span></div><div class="row3" style="margin-bottom:auto"><div><b>${e.counts.days}</b><span>zile</span></div><div><b>${e.counts.logos}</b><span>parteneri</span></div><div><b>${e.last.editionNum}</b><span>ediții</span></div></div></div>`,
    `<div class="post tall speaker">${top(e.key, 'Pe scenă')}<div class="faces" style="margin:auto 0">${faces.map((s) => `<div><img src="/assets/${e.key}/${s.img}" alt=""><p><b>${esc(s.name)}</b><span>${esc(s.role)}</span></p></div>`).join('')}</div></div>`,
    `<div class="post tall ${photoCls(e, e.moments[1])}">${lowRes(e, e.moments[1]) ? '' : photoLayer(e, e.moments[1])}${top(e.key)}${lowRes(e, e.moments[1]) ? photoLayer(e, e.moments[1]) : ''}<div class="body"><p class="kick">${esc(e.last.dates)}</p><h1>${esc(e.last.venueShort)}</h1></div></div>`,
    `<div class="post tall wait">${top(e.key, '', '')}<div class="pic"><img src="/assets/${e.key}/${e.moments[2] || e.moments[0]}" alt=""></div><h1>Ne vedem în <em>${esc(e.next.when)}</em></h1><p class="sub">Lista de așteptare · ${esc(e.prod.replace('https://', ''))}</p></div>`,
  ];
}

/** Cele 12 postări FoodBiz: știri, rezumatul săptămânii, newsletter, calendarul familiei. */
function foodbizItems(posts, events) {
  const a = ACCOUNTS.foodbiz;
  const news = posts.filter((p) => !/regizoar|film/i.test(p.title));
  const cat = (p) => (p.categories.find((c) => c !== 'ȘTIRI') || p.categories[0] || 'Știri').toUpperCase();
  const size = (t) => (t.length > 95 ? 's' : t.length > 65 ? 'm' : '');
  const tones = ['', 'ink', '', 'red'];
  const newsItem = (p, i) => ({
    type: 'news', goal: 'Trafic site', title: p.title,
    html: `<div class="post news ${tones[i % 4]}">${top('foodbiz', cat(p), 'red')}
<h1 class="${size(p.title)}">${esc(p.title)}</h1><p class="meta">${roShort(p.date)} · FoodBiz.ro</p>
${bottom(a.handle, 'Citește articolul · link în bio')}</div>`,
    caption: `${p.title}\n\nArticolul complet e pe FoodBiz.ro, linkul e în bio.`,
  });
  const ev = Object.values(events);
  const items = [
    ...news.slice(0, 3).map(newsItem),
    { type: 'round', goal: 'Trafic site', title: 'Săptămâna în 4 titluri',
      html: `<div class="post news round">${top('foodbiz', 'Rezumatul săptămânii', 'red')}<h1>Săptămâna în <em>4 titluri</em></h1><ol>${news.slice(3, 7).map((p) => `<li><small>${esc(cat(p))}</small>${esc(p.title)}</li>`).join('')}</ol>${bottom(a.handle)}</div>`,
      caption: `Săptămâna în industria alimentară, în 4 titluri:\n\n${news.slice(3, 7).map((p) => `• ${p.title}`).join('\n')}\n\nToate articolele, pe FoodBiz.ro.` },
    ...news.slice(7, 10).map((p, i) => newsItem(p, i + 1)),
    { type: 'cal', goal: 'Lista de așteptare', title: 'Calendarul evenimentelor 2027',
      html: `<div class="post news ink cal">${top('foodbiz', 'Evenimente', 'red')}<h1>Calendarul <em>2027</em></h1><ul>${ev.map((e) => `<li><i style="background:${e.accent}"></i>${esc(e.name)}<span>${esc(e.next.when)} · ${esc(e.city)}</span></li>`).join('')}</ul>${bottom(a.handle, 'Lista de așteptare · link în bio')}</div>`,
      caption: `Trei summituri, două orașe, un singur calendar:\n\n${ev.map((e) => `• ${e.name}: ${e.next.when}, ${e.city}`).join('\n')}\n\nDatele exacte le anunțăm aici primele. Lista de așteptare e în bio.` },
    ...news.slice(10, 13).map((p, i) => newsItem(p, i + 2)),
    { type: 'news', goal: 'Abonați newsletter', title: 'Newsletterul FoodBiz',
      html: `<div class="post news red">${top('foodbiz', 'Newsletter', 'red')}<h1>Industria alimentară, <em>într-un singur e-mail</em></h1><p class="meta">Vineri dimineața · gratuit · fără spam</p>${bottom(a.handle)}</div>`,
      caption: `Cele mai importante știri din agricultură, procesare și retail, într-un singur e-mail, vineri dimineața. Abonarea e gratuită, linkul e în bio.` },
  ];
  return items.map((it, i) => ({ ...it, id: `foodbiz-${String(i + 1).padStart(2, '0')}`, account: 'foodbiz', tags: a.tags }));
}

/** Programarea pe 4 săptămâni: fiecare cont are zilele lui, reel-urile ies în weekend. */
function schedule(items) {
  const days = { fif: [1, 4], bfs: [2, 5], tifs: [3, 6], foodbiz: [1, 3, 5] };
  const reelWeek = { fif: 1, bfs: 2, tifs: 3 };
  const out = [];
  for (const [acc, wd] of Object.entries(days)) {
    const list = items.filter((i) => i.account === acc);
    const slots = [];
    for (let d = 0; d < 28; d++) { const s = addDays(START, d); if (wd.includes(new Date(`${s}T12:00:00Z`).getUTCDay())) slots.push(s); }
    let k = 0;
    for (const it of list) {
      if (it.reel) it.date = addDays(START, reelWeek[acc] * 7 + 6);
      else { while (k < slots.length && out.some((o) => o.account === acc && o.date === slots[k])) k++; it.date = slots[k++] || addDays(START, 27); }
      out.push(it);
    }
  }
  return out;
}

const LINKEDIN = (events) => {
  const [fif, bfs, tifs] = ['fif', 'bfs', 'tifs'].map((k) => events[k]);
  return [
    { key: 'bfs', when: 'Săptămâna 1', title: 'Anunțul ediției aniversare', text: `${bfs.name} ajunge în ${bfs.next.year} la ediția a ${bfs.next.edition === 'X' ? 'zecea' : bfs.next.edition}.\n\nÎn ${bfs.last.year}, ${de(bfs.counts.speakers, 'speakeri')} au urcat pe scenă la ${bfs.last.venueShort}: retaileri, procesatori, bancheri, autorități și universități. Toți cu aceeași întrebare: ce ajunge, de fapt, de la furcă la furculiță și cine decide asta?\n\nÎn ${bfs.next.when} continuăm discuția. Programul și data exactă le anunțăm în ianuarie; dacă vreți să le aflați înaintea tuturor, lista de așteptare e în primul comentariu.\n\n#BucharestFoodSummit #agribusiness #industriaalimentara` },
    { key: 'fif', when: 'Săptămâna 2', title: 'Trei idei din sală', text: `Trei lucruri pe care le-am auzit la ${fif.name} ${fif.last.year} și pe care le ducem mai departe în ${fif.next.year}:\n\n1. ${fif.themes[0]}\n2. ${fif.themes[1]}\n3. ${fif.themes[2]}\n\nPe fiecare dintre ele au vorbit oameni care le trăiesc zilnic: fermieri, procesatori, cercetători. Ediția ${fif.next.edition} revine în ${fif.next.when}.\n\nCe temă ar trebui să deschidă programul? Răspunsurile din comentarii ajung direct la echipa de program.\n\n#FoodIntelForum #agricultura #fermieri` },
    { key: 'tifs', when: 'Săptămâna 3', title: 'Invitație pentru parteneri', text: `Căutăm parteneri pentru ${tifs.name} ${tifs.next.year}.\n\nÎn ${tifs.last.year}, ${de(tifs.counts.logos, 'companii și instituții')} au fost alături de noi, iar ${de(tifs.counts.speakers, 'speakeri')} au adus în aceeași sală fermieri, procesatori și retaileri din vestul țării.\n\nDacă publicul vostru e lanțul agroalimentar din Banat și din vestul României, avem pachete de vizibilitate, de prezență în program și de standuri. Oferta completă e la „Devino sponsor” pe site; pentru o discuție de 15 minute, scrieți-mi direct.\n\n#TimisoaraFoodSummit #Banat #agrifood` },
  ];
};

function postSheetData(items) {
  return items.map((i) => ({ id: i.id, account: i.account, title: i.title, goal: i.goal, date: i.date ? longDate(i.date) : '', caption: i.caption, tags: i.tags.map((t) => `#${t}`).join(' '), reel: !!i.reel }));
}

export async function render({ events, readJson }) {
  const files = {};
  const list = Object.values(events);
  const fb = await readJson('data/raw/foodbiz.json');
  const items = schedule([...list.flatMap(eventItems), ...foodbizItems(fb.posts, events)]);
  const manifest = [];
  const renderDoc = (body, accent, h) => `<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="robots" content="noindex"><link rel="stylesheet" href="/css/social.css"><style>:root{--accent:${accent}}html,body{height:${h}px}</style></head><body>${body}</body></html>`;
  const accentOf = (key) => events[key]?.accent || '#ed1c26';

  for (const it of items.filter((x) => !x.reel)) {
    files[`marketing/_render/${it.id}/index.html`] = renderDoc(it.html, accentOf(it.account), 1350);
    manifest.push({ id: it.id, w: 1080, h: 1350 });
  }
  for (const e of list) {
    reelScenes(e).forEach((html, i) => {
      const id = `${e.key}-reel-${i + 1}`;
      files[`marketing/_render/${id}/index.html`] = renderDoc(html, e.accent, 1920);
      manifest.push({ id, w: 1080, h: 1920, reel: e.key });
    });
  }
  files['marketing/_render/manifest.json'] = JSON.stringify(manifest, null, 1);

  const accounts = ['bfs', 'fif', 'tifs', 'foodbiz'].map((k) => ({ key: k, ...ACCOUNTS[k], name: events[k]?.name || 'FoodBiz', accent: accentOf(k), items: items.filter((i) => i.account === k).sort((a, b) => (a.date < b.date ? 1 : -1)) }));
  const bio = (k) => {
    if (k === 'foodbiz') return ['Revista industriei alimentare din România', 'Știri zilnice din agricultură, procesare și retail', '↓ Newsletter și evenimente 2027'];
    const e = events[k];
    return [plain(e.promise.alt[0]), `Ediția ${e.next.edition} · ${e.next.when} · ${e.city}`, '↓ Lista de așteptare 2027'];
  };
  const thumb = (it) => (it.reel ? `/marketing/reels/${it.account}.jpg` : `/marketing/thumbs/${it.id}.jpg`);
  const total = items.filter((i) => !i.reel).length;
  const reels = list.length;
  const status = { ok: 'Activ', warn: 'Există, nefolosit', no: 'Lipsește' };
  const cell = ([s, t]) => `<td class="st-${s}"><b>${status[s]}</b><span>${esc(t)}</span></td>`;
  const nameOf = (k) => (k === 'foodbiz' ? 'FoodBiz' : events[k].name);

  // calendarul: 4 săptămâni × 7 zile, fiecare zi cu postările ei
  const cal = [];
  for (let w = 0; w < 4; w++) {
    const row = [];
    for (let d = 0; d < 7; d++) {
      const day = addDays(START, w * 7 + d);
      const its = items.filter((i) => i.date === day);
      const li = LINKEDIN(events).filter((_, j) => j === w && d === 1);
      row.push({ day, its, li });
    }
    cal.push(row);
  }
  const short = (k) => (k === 'foodbiz' ? 'FoodBiz' : events[k].short);
  const typeName = { photo: 'Foto + promisiune', stat: 'Cifre', speaker: 'Speaker', reel: 'Reel', persona: 'Profil', themes: 'Teme', logos: 'Parteneri', wait: 'Lista de așteptare', news: 'Știre', round: 'Rezumat', cal: 'Calendar' };

  const body = `
<section class="hero inset mk-hero" style="margin-top:12px">
<div class="hero-bg"><img src="/assets/bfs/gallery/06.webp" alt="" width="1600" height="1067" fetchpriority="high"></div>
<div class="hero-in">
<div class="pills"><span class="pill"><i></i>Pachet de marketing · propunere</span><a class="pill" href="/">← Înapoi la prezentare</a></div>
<h1 class="h-xl" style="max-width:15ch">De la conturi <em>tăcute</em> la un calendar plin.</h1>
<p class="lead">Ce am găsit pe Instagram, Facebook, LinkedIn și YouTube, plus primele patru săptămâni de conținut, gata de publicat: ${total} de postări, ${reels} reel-uri și textele lor, generate din aceleași date ca site-urile.</p>
<div class="hero-cta"><a class="btn btn-primary arrow" href="#instagram">Vezi conturile</a><a class="link" href="#audit">Auditul</a></div>
</div>
</section>

<section class="section tight" aria-label="Pachetul în cifre"><div class="wrap"><div class="stats rv">
<div class="stat"><b>4</b><span>conturi de Instagram</span><small>unul există, trei sunt de creat</small></div>
<div class="stat"><b>${total}</b><span>postări gata făcute</span><small>cu text, hashtaguri și scop</small></div>
<div class="stat"><b>${reels}</b><span>reel-uri</span><small>câte unul pentru fiecare eveniment</small></div>
<div class="stat"><b>28</b><span>de zile planificate</span><small>Instagram și LinkedIn</small></div>
</div></div></section>

<section class="section alt" id="audit"><div class="wrap">
<div class="head"><div><p class="eyebrow">Auditul</p><h2 class="h-lg">Unde sunt <em>astăzi</em></h2><p class="lead">Verificat pe ${AUDIT_DATE}, fără cont. Instagram și Facebook nu afișează numărul de postări fără autentificare, așa că acolo am notat doar dacă un cont există și dacă site-ul trimite spre el.</p></div></div>
<div class="audit-wrap"><table class="audit"><thead><tr><th>Brand</th><th>Ce leagă site-ul</th><th>Instagram</th><th>Facebook</th><th>LinkedIn</th><th>YouTube</th></tr></thead><tbody>
${AUDIT.map((r) => `<tr><th scope="row">${esc(nameOf(r.key))}</th><td><span>${esc(r.site)}</span></td>${cell(r.ig)}${cell(r.fb)}${cell(r.li)}${cell(r.yt)}</tr>`).join('')}
</tbody></table></div>
<div class="cards" style="margin-top:40px">
<article class="card"><span class="num">01</span><h3>Niciun site nu trimite spre Instagram sau LinkedIn</h3><p>Exact canalele unde stau decidenții (LinkedIn) și publicul tânăr din industrie (Instagram) nu sunt legate de nicăieri.</p></article>
<article class="card"><span class="num">02</span><h3>Fiecare brand are alte canale</h3><p>FIF are LinkedIn, BFS are Instagram, TiFS are doar Facebook, FoodBiz doar Facebook. Nu există o regulă comună pentru nume, bio și linkuri.</p></article>
<article class="card"><span class="num">03</span><h3>Conținutul există deja</h3><p>${list.reduce((n, e) => n + e.counts.speakers, 0)} de speakeri, sute de poze, ${fb.posts.length} de articole recente în FoodBiz și 59 de clipuri pe YouTube. Lipsește doar sistemul care le scoate în feed.</p></article>
</div>
</div></section>

<section class="section" id="strategie"><div class="wrap">
<div class="head"><div><p class="eyebrow">Strategia</p><h2 class="h-lg">Fiecare canal are <em>un rol</em></h2><p class="lead">Fiecare postare are un singur scop și un singur link. Scopul e scris pe fiecare postare din machetă.</p></div></div>
<div class="roles">
<div><b>Instagram</b><p>Imaginea evenimentelor: oameni, săli pline, culise. Aduce urmăritori pe lista de așteptare, prin linkul din bio.</p></div>
<div><b>LinkedIn</b><p>Canalul de vânzare: aici stau directorii care cumpără bilete de companie și aprobă sponsorizări.</p></div>
<div><b>Facebook</b><p>Aceleași postări ca pe Instagram, plus evenimentul creat pe Facebook pentru fiecare ediție.</p></div>
<div><b>YouTube</b><p>Înregistrările sesiunilor, tăiate în clipuri scurte (Shorts) cu câte o idee din fiecare panel.</p></div>
</div>
<div class="pillars">
<div><span>01</span><h3>Oameni</h3><p>Speakeri, organizatori, participanți. Fețe și nume, nu logouri.</p></div>
<div><span>02</span><h3>Idei</h3><p>Temele din program și articolele FoodBiz, reduse la o idee pe postare.</p></div>
<div><span>03</span><h3>Dovezi</h3><p>Cifre din edițiile trecute, parteneri, săli pline: motivul pentru care merită să vii.</p></div>
</div>
</div></section>

<section class="section alt" id="instagram"><div class="wrap">
<div class="head"><div><p class="eyebrow">Macheta</p><h2 class="h-lg">Cum ar arăta <em>contul</em></h2><p class="lead">Primele 4 săptămâni, cu cea mai nouă postare sus. Apasă pe o postare ca să vezi textul, hashtagurile, data și scopul ei, sau ca s-o descarci.</p></div></div>
<div class="tabs" role="tablist" aria-label="Contul">${accounts.map((a, i) => `<button type="button" role="tab" id="acc-${a.key}" aria-controls="ig-${a.key}" aria-selected="${i === 0}">${esc(a.name)}</button>`).join('')}</div>
${accounts.map((a, i) => `<div class="ig-stage" role="tabpanel" id="ig-${a.key}" aria-labelledby="acc-${a.key}"${i === 0 ? '' : ' data-off'}>
<div class="phone" style="--acc:${a.accent}"><div class="ig">
<div class="ig-top"><b>${esc(a.handle)}</b><span class="badge ${a.exists ? 'yes' : ''}">${a.exists ? 'Cont existent' : 'Cont de creat'}</span></div>
<div class="ig-head"><div class="ig-av"><img src="${logoOf(a.key)}" alt=""></div><div class="ig-n"><div><b>${a.items.length}</b><span>postări</span></div><div><b>–</b><span>urmăritori</span></div><div><b>–</b><span>urmăriri</span></div></div></div>
<div class="ig-bio"><b>${esc(a.name)}</b>${bio(a.key).map((l) => `<span>${esc(l)}</span>`).join('')}<a>${esc(a.key === 'foodbiz' ? 'foodbiz.ro' : events[a.key].prod.replace('https://', ''))}</a></div>
<div class="ig-grid">${a.items.map((it) => `<button type="button" class="ig-cell" data-post="${it.id}" aria-label="${esc(it.title)}"><img src="${thumb(it)}" alt="" loading="lazy" width="360" height="450">${it.reel ? '<i class="reel-ico" aria-hidden="true">▶</i>' : ''}</button>`).join('')}</div>
</div></div>
<div class="ig-side"><h3>${esc(a.name)}</h3><p>${a.exists ? 'Contul există. Îi lipsesc postările regulate și legătura de pe site.' : `Contul @${esc(a.handle)} e liber. Numele propus urmează domeniul site-ului.`}</p>
<ul class="ticks">${[...new Set(a.items.map((it) => it.goal))].map((g) => `<li>${esc(g)}: ${a.items.filter((it) => it.goal === g).length} ${a.items.filter((it) => it.goal === g).length === 1 ? 'postare' : 'postări'}</li>`).join('')}</ul>
<p class="small">Hashtaguri: ${a.tags.map((t) => `#${esc(t)}`).join(' ')}</p></div>
</div>`).join('')}
</div></section>

<section class="section" id="reels"><div class="wrap">
<div class="head"><div><p class="eyebrow">Reel-uri</p><h2 class="h-lg">Ediția 2026 în <em>13 secunde</em></h2><p class="lead">Făcute automat din pozele și cifrele fiecărei ediții. Muzica se adaugă la publicare, din biblioteca Instagram, ca să nu existe probleme de drepturi.</p></div></div>
<div class="reels">${list.map((e) => `<figure><video src="/marketing/reels/${e.key}.mp4" poster="/marketing/reels/${e.key}.jpg" muted loop playsinline preload="none" width="1080" height="1920"></video><figcaption><b>${esc(e.name)}</b><a href="/marketing/reels/${e.key}.mp4" download>Descarcă MP4</a></figcaption></figure>`).join('')}</div>
</div></section>

<section class="section alt" id="calendar"><div class="wrap">
<div class="head"><div><p class="eyebrow">Calendarul</p><h2 class="h-lg">Primele <em>patru săptămâni</em></h2><p class="lead">Propunere de pornire de la ${longDate(START)} ${START.slice(0, 4)}. Fiecare cont are zilele lui fixe, iar reel-urile ies duminica. Postările de Instagram se deschid la click.</p></div></div>
<div class="cal-wrap"><div class="calendar">
${['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'].map((d) => `<div class="cal-h">${d}</div>`).join('')}
${cal.flat().map((c) => `<div class="cal-d"><span class="cal-n">${Number(c.day.slice(8))} ${MONTHS[Number(c.day.slice(5, 7)) - 1].slice(0, 3)}.</span>${c.its.map((it) => `<button type="button" class="chip" data-post="${it.id}" style="--c:${accentOf(it.account)}"><i></i>${esc(short(it.account))} · ${esc(typeName[it.type])}</button>`).join('')}${c.li.map((l) => `<a class="chip li" href="#linkedin" style="--c:#0a66c2"><i></i>LinkedIn · ${esc(events[l.key].short)}</a>`).join('')}</div>`).join('')}
</div></div>
</div></section>

<section class="section" id="linkedin"><div class="wrap">
<div class="head"><div><p class="eyebrow">LinkedIn</p><h2 class="h-lg">Unde se <em>vând</em> biletele de companie</h2><p class="lead">Câte o postare pe săptămână, scrisă pentru directori și potențiali parteneri. Trei exemple, câte unul pentru fiecare eveniment.</p></div></div>
<div class="li-posts">${LINKEDIN(events).map((p) => `<article class="li-post"><header><img src="${logoOf(p.key)}" alt=""><div><b>${esc(events[p.key].name)}</b><span>${esc(p.when)} · ${esc(p.title)}</span></div></header><p>${esc(p.text).replace(/\n/g, '<br>')}</p><button type="button" class="btn btn-ghost btn-sm" data-copy>Copiază textul</button></article>`).join('')}</div>
</div></section>

<section class="section alt" id="sistem"><div class="wrap">
<div class="head"><div><p class="eyebrow">Cum funcționează</p><h2 class="h-lg">Un <em>sistem</em>, nu 36 de imagini</h2></div></div>
<div class="cards">
<article class="card"><span class="num">Date</span><h3>Aceeași sursă ca site-ul</h3><p>Speakerii, pozele, cifrele și temele vin din fișierele de date ale site-urilor. Când se adaugă un speaker 2027, postarea lui se generează singură.</p></article>
<article class="card"><span class="num">AI</span><h3>Textele, scrise cu AI și verificate de om</h3><p>Textele pornesc din date și sunt revizuite înainte de publicare. Nicio cifră nu e inventată: tot ce apare în postări există pe site-urile oficiale.</p></article>
<article class="card"><span class="num">Timp</span><h3>Câteva minute pe săptămână</h3><p>Un script transformă șabloanele în imagini și reel-uri (scripts/render-social.mjs). Omul alege, ajustează textul și programează postările.</p></article>
</div>
<div class="kpi">
<h3>Ce măsurăm din prima lună</h3>
<ul class="ticks"><li>Câte persoane intră pe lista de așteptare din fiecare canal (linkuri cu parametri UTM, deja pregătite în bio)</li><li>Rata de interacțiune pe tip de postare: speaker, cifre, teme, parteneri</li><li>Câte cereri „Devino sponsor” vin din LinkedIn</li><li>Câte clicuri de pe FoodBiz ajung pe paginile evenimentelor</li></ul>
<p class="small">Țintele de creștere le stabilim după primele 4 săptămâni, pe cifrele reale ale conturilor.</p>
</div>
<div class="quick">
<h3>Ce se poate face chiar din prima zi</h3>
<ol><li>Linkuri spre Instagram, Facebook, LinkedIn și YouTube în subsolul fiecărui site</li><li>Conturi de Instagram pentru FIF, TiFS și FoodBiz, cu nume identice cu domeniile</li><li>Pagini de companie pe LinkedIn pentru BFS și TiFS</li><li>Bio-uri cu aceeași structură: promisiune, ediția următoare, link spre lista de așteptare</li><li>Canalul de YouTube redenumit sau legat clar de familia de evenimente</li></ol>
</div>
</div></section>

<dialog class="sheet post-sheet" id="post"><form method="dialog"><button class="sheet-x" aria-label="Închide">×</button></form><div class="sheet-in"></div></dialog>
<script type="application/json" id="posts-data">${JSON.stringify(postSheetData(items)).replace(/</g, '\\u003c')}</script>
<footer class="footer" style="padding:40px 0 64px"><div class="wrap"><div class="legal" style="margin-top:0"><span>Concept neoficial. Postările nu au fost publicate; mărcile, pozele și numele aparțin organizatorilor.</span><span><a href="/">Prezentare</a> · <a href="/plan-seo-geo/">Plan SEO + GEO</a> · <a href="/pipeline/">Pipeline</a></span></div></div></footer>`;

  files['marketing/index.html'] = page({
    title: 'Pachet de marketing social · Familia FoodBiz (concept)',
    desc: `Auditul canalelor sociale și primele 4 săptămâni de conținut pentru FIF, BFS, TiFS și FoodBiz: ${total} de postări, ${reels} reel-uri, calendar și LinkedIn.`,
    canonical: `${DEMO_ORIGIN || 'http://localhost:3000'}/marketing/`, siteName: 'Familia FoodBiz – concept de redesign',
    ogImage: `${DEMO_ORIGIN}/og.jpg`, css: ['/css/foodbiz.css', '/css/marketing.css'], scripts: ['/js/marketing.js'],
    body: `<main id="continut">${body}</main>`,
  });
  return files;
}

