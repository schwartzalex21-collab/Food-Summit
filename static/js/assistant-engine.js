/* Motorul local al asistentului de eveniment.
   Fără model de limbaj și fără rețea: înțelege întrebarea prin reguli (intenție + entități)
   și răspunde numai din datele evenimentului (knowledge.json).
   Rulează la fel în browser și în Node (testele din scripts/test-assistant.mjs). */
(function (root) {
  'use strict';

  /* ---------- text ---------- */
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[șş]/g, 's').replace(/[țţ]/g, 't').replace(/[^a-z0-9%€.]+/g, ' ').replace(/\s+/g, ' ').trim();
  const words = (s) => norm(s).replace(/\./g, ' ').split(' ').filter(Boolean);
  const eur = (n) => new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' €';

  /** Distanță de editare în care două litere inversate contează ca o singură greșeală. */
  function lev(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 2) return 3;
    const d = [];
    for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  /** Un cuvânt „lovește” o rădăcină dacă începe cu ea sau diferă printr-o literă (greșeli de tastare). */
  const hit = (tok, stem) => tok.startsWith(stem) || (stem.length >= 6 && tok.length >= stem.length && lev(tok.slice(0, stem.length), stem) <= 1);
  const same = (a, b) => a === b || (a.length >= 6 && b.length >= 6 && lev(a, b) <= 1);

  /* ---------- vocabular ---------- */
  const G = {
    price: ['pret', 'cost', 'tarif', 'taxa', 'price', 'fee', 'much', 'gratis', 'gratuit', 'free'],
    priceWeak: ['bilet', 'bani', 'plat', 'ticket', 'pachet'],
    discount: ['reducer', 'discount', 'early', 'timpuri', 'corporat', 'ieftin', 'oferta special', 'promot', 'cheaper'],
    when: ['cand', 'data', 'datele', 'perioad', 'luna', 'when', 'date', 'dates'],
    where: ['unde', 'locati', 'adresa', 'sala', 'salii', 'oras', 'cladir', 'in ce loc', 'where', 'venue', 'location', 'address'],
    who: ['cine', 'who'],
    speak: ['speaker', 'vorbit', 'vorbes', 'invitat', 'prezent', 'lector', 'tinut', 'speak', 'talk'],
    moder: ['moderat', 'modera', 'host'],
    program: ['program', 'agenda', 'orar', 'sesiun', 'conferint', 'panel', 'schedule', 'session', 'desfasur', 'facut', 'intampl', 'discut', 'dezbat', 'petrecut', 'avut loc', 'happen', 'topic'],
    time: ['ora', 'orele', 'incepe', 'incep', 'termin', 'dureaz', 'start', 'time', 'long'],
    next: ['urmat', 'viitoa', '2027', 'next', 'noua editie', 'la anul', 'anul viitor', 'upcoming'],
    last: ['2026', 'trecut', 'ultima editie', 'anul acesta', 'last', 'previous'],
    sponsor: ['sponsor', 'partener', 'sustin', 'partner'],
    register: ['inscri', 'inregistr', 'particip', 'rezerv', 'register', 'sign up', 'signup', 'attend', 'join', 'sa merg', 'sa vin', 'vreau sa vin', 'cumpar', 'buy', 'iau bilet'],
    pay: ['plata', 'plates', 'factur', 'card', 'transfer', 'tva', 'invoice', 'payment', 'pay'],
    wait: ['lista de astept', 'asteptare', 'waitlist', 'anunta ma', 'ma anunti', 'ma poti anunta', 'sa ma anunt', 'notify me'],
    deadline: ['termen', 'pana cand', 'deadline', 'limita'],
    contact: ['contact', 'telefon', 'email', 'e mail', 'mail', 'sun', 'suna', 'sunati', 'va scriu', 'sa scriu', 'phone', 'reach'],
    team: ['echip', 'organiz', 'team', 'organis'],
    include: ['includ', 'benefici', 'primesc', 'acces la', 'what do i get', 'ofera', 'cuprind'],
    expo: ['expun', 'expoz', 'stand', 'degust', 'mostr', 'exhibit', 'booth', 'tasting', 'produsele mele', 'imi prezint'],
    theme: ['teme', 'tema', 'subiect', 'topics', 'themes', 'despre ce se vorb'],
    about: ['despre eveniment', 'descri', 'povest', 'tell me about', 'about the event', 'about this event'],
    audience: ['cui se adres', 'pentru cine', 'public', 'cine vine', 'cine participa', 'cine poate', 'cine are voie', 'poate participa', 'who can', 'who attends', 'audience', 'ce fel de oameni'],
    count: ['cati', 'cate', 'numar', 'how many', 'cat de multi'],
    edition: ['editi', 'edition', 'de cand', 'istoric', 'ani de', 'a cata'],
    family: ['alte evenimente', 'celelalte', 'foodbiz', 'food biz', 'revista', 'other events', 'evenimente surori', 'mai organizati'],
    cls: ['clubleaderspace', 'club leader', 'leader space', 'seara exclusiv', 'vip', 'cina'],
    network: ['networking', 'cunosc', 'intalnesc', 'socializ', 'relation'],
    gallery: ['poze', 'fotograf', 'galerie', 'imagini', 'photos', 'pictures', 'video', 'inregistr'],
    bespeaker: ['fiu speaker', 'fi speaker', 'devin speaker', 'sa vorbesc', 'sa prezint', 'propun un speaker', 'become a speaker', 'apply to speak', 'tin o prezentare', 'speaker la voi', 'sa fiu invitat'],
    press: ['presa', 'jurnalist', 'acreditar', 'press', 'media pass', 'interviu'],
    online: ['online', 'stream', 'live', 'zoom', 'de la distanta', 'remote', 'virtual'],
    lang: ['limba', 'traducer', 'engleza', 'romana', 'language', 'english', 'translation'],
    stay: ['unde stau', 'unde dorm', 'unde ma cazez', 'unde sa stau', 'cazare', 'cazez', 'hotel', 'parc', 'transport', 'ajung', 'metrou', 'aeroport', 'parking', 'accommodation', 'how to get'],
    dress: ['tinuta', 'dress', 'imbrac', 'cod vestiment'],
    food: ['mancare', 'pranz', 'masa de', 'meniu', 'cafea', 'coffee', 'lunch', 'catering', 'vegetarian'],
    refund: ['anul', 'retur', 'rambours', 'bani inapoi', 'refund', 'cancel', 'renunt', 'transfer biletul'],
    cert: ['diplom', 'certificat', 'certificate'],
    hello: ['salut', 'buna', 'hello', 'hei', 'hey', 'servus', 'neata', 'hi'],
    thanks: ['multumesc', 'mersi', 'multam', 'thanks', 'thank you', 'ms', 'super', 'perfect', 'ok'],
    bye: ['pa', 'la revedere', 'bye', 'o zi buna'],
    help: ['ajut', 'ce poti', 'ce stii', 'ce pot sa te intreb', 'help', 'what can you'],
    bot: ['cine esti', 'esti robot', 'esti om', 'esti ai', 'esti un bot', 'cu un om', 'om real', 'operator', 'human', 'who are you', 'are you a bot', 'chatgpt', 'claude'],
    why: ['de ce', 'merita', 'why', 'worth', 'ce castig', 'motive'],
    persons: ['bilet', 'persoan', 'participan', 'oameni', 'coleg', 'angajat', 'locuri', 'insi', 'people', 'person', 'ticket', 'seat', 'reprezentan'],
  };
  const STOP = new Set(('care cand unde cine este sunt pentru despre din la in si sau cu de pe ce cat cum are au fost fi mai un o ale lui lor imi mi se vreau spune zi ziua zile ' +
    'vorbeste vorbesc eveniment evenimentul editia anul acest aceasta acolo aici doar inca foarte poti pot stii stiu vrea avea avem aveti este fie fara prin intre ' +
    'the and for with what when where who how does can you tell about that this from have will there day first second third').split(' '));
  const ORG_STOP = new Set('zilei ziua evenimentul radio lumea banilor vest design systems development home smart lactate programul program clubleaderspace romania romaniei bucuresti timisoara universitatea academia institutul director directoare presedinte vicepresedinte centrul general nationala national consiliul comisia comitetul asociatia federatia camera antreprenor fermier rector membru manager fondator partea stat pentru agricultura dezvoltare cercetare europa europeana business food summit forum'.split(' '));
  const NUMW = { un: 1, unu: 1, una: 1, singur: 1, one: 1, doi: 2, doua: 2, two: 2, trei: 3, three: 3, patru: 4, four: 4, cinci: 5, five: 5, sase: 6, six: 6, sapte: 7, seven: 7, opt: 8, eight: 8, zece: 10, ten: 10 };
  const WEEK = { luni: 'luni', monday: 'luni', marti: 'marti', tuesday: 'marti', miercuri: 'miercuri', wednesday: 'miercuri', joi: 'joi', thursday: 'joi', vineri: 'vineri', friday: 'vineri', sambata: 'sambata', saturday: 'sambata', duminica: 'duminica', sunday: 'duminica' };
  const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
  const EN_MARK = new Set('what when where who how which does is are the can much many price cost tickets speakers register schedule venue did was were about any there please'.split(' '));

  /* ---------- index peste datele evenimentului ---------- */
  function buildIndex(kb) {
    const people = new Map();
    const add = (name, role, extra) => {
      if (!name) return null;
      const key = norm(name).split(' ').sort().join(' ');
      let p = people.get(key);
      if (!p) { p = { name, role: role || '', toks: norm(name).split(' ').filter((t) => t.length > 1), where: [], mods: [], team: '' }; people.set(key, p); }
      if (!p.role && role) p.role = role;
      if (extra) extra(p);
      return p;
    };
    (kb.speakers || []).forEach((s) => add(s.name, s.role));
    (kb.days || []).forEach((d, di) => d.sessions.forEach((s) => {
      (s.people || []).forEach((x) => add(x.name, x.role, (p) => p.where.push({ di, s, talk: x.talk, group: x.group })));
      (s.moderators || []).forEach((m) => { const mm = m.match(/^(.*?)(?:\s*\((.*)\))?$/); add(mm[1].trim(), mm[2] || '', (p) => p.mods.push({ di, s })); });
    }));
    (kb.team || []).forEach((t) => add(t.name, '', (p) => { p.team = t.role; }));
    const list = Array.from(people.values());
    // organizații: cuvinte „proprii” din funcții și din numele sponsorilor
    const orgs = new Map();
    const addOrg = (text, ref) => String(text || '').split(/[^A-Za-zĂÂÎȘȚăâîșțÀ-ÿ0-9&]+/).forEach((w) => {
      const n = norm(w);
      if (n.length < 3 || ORG_STOP.has(n) || STOP.has(n)) return;
      const proper = /^[A-ZĂÂÎȘȚ]/.test(w), acr = /^[A-ZĂÂÎȘȚ]{3,}$/.test(w);
      if (!proper || (n.length < 4 && !acr)) return;
      if (!orgs.has(n)) orgs.set(n, new Set());
      orgs.get(n).add(ref);
    });
    list.forEach((p) => addOrg(p.role, p));
    const sponsors = [];
    (kb.sponsors || []).forEach((t) => t.names.forEach((nm) => sponsors.push({ name: nm, tier: t.tier, toks: words(nm).filter((w) => w.length >= 4 && !ORG_STOP.has(w)) })));
    const start = kb.last.start, end = kb.last.end;
    const eventDays = kb.days.map((d, i) => ({ d, i })).filter((x) => x.d.date >= start && x.d.date <= end);
    const nameSet = new Set(); list.forEach((p) => p.toks.forEach((t) => { if (t.length >= 5) nameSet.add(t); }));
    return { nameSet, people: list, orgs, sponsors, eventDays: eventDays.length ? eventDays : kb.days.map((d, i) => ({ d, i })) };
  }

  /* ---------- analiza întrebării ---------- */
  function parse(q, kb, ix) {
    const n = ' ' + norm(q) + ' ', toks = words(q);
    const kw = toks.filter((t) => !ix.nameSet.has(t));
    const has = (g) => G[g].some((s) => (s.includes(' ') ? n.includes(' ' + s) || n.includes(s + ' ') : kw.some((t) => hit(t, s))));
    const flags = {};
    Object.keys(G).forEach((g) => { flags[g] = has(g); });
    // cuvinte scurte care altfel dau potriviri false
    flags.hello = toks.length <= 4 && G.hello.some((s) => toks.includes(s) || n.includes(' ' + s + ' '));
    flags.thanks = toks.length <= 5 && G.thanks.some((s) => toks.includes(s) || (s.includes(' ') && n.includes(s)));
    flags.bye = toks.length <= 4 && G.bye.some((s) => toks.includes(s) || (s.includes(' ') && n.includes(s)));
    flags.contact = flags.contact && !/\b(vorbit|vorbes)/.test(n) ? G.contact.some((s) => toks.some((t) => t === s || (s.length >= 5 && hit(t, s))) || (s.includes(' ') && n.includes(s))) : false;
    flags.time = /\b(la ce ora|ce ora|de la ce ora|pana la ce ora|cat dureaza|cat tine|what time|how long|ora de incepere)\b/.test(n) || toks.some((t) => hit(t, 'incepe') || hit(t, 'termin') || hit(t, 'dureaz'));
    flags.deadline = /\b(termenul|termen|deadline|pana cand|data limita|until when)\b/.test(n);
    flags.refund = /\b(anulez|anulare|anula|retur|rambours|bani\w* inapoi|refund|cancel|renunt)/.test(n);
    flags.online = toks.some((t) => ['online', 'stream', 'streaming', 'zoom', 'remote', 'virtual', 'live'].includes(t)) || n.includes('de la distanta');
    flags.food = /\b(mancar\w*|pranz\w*|meniu\w*|cafea|cafele|cafeaua|coffee|lunch|catering|vegetarian\w*)\b/.test(n);
    flags.dress = /\b(tinuta|tinute|dress|imbrac\w*|vestimentar\w*)\b/.test(n);
    flags.about = flags.about || (/\b(ce (este|e|inseamna)|despre ce (e|este)|what is)\b/.test(n) && /\b(eveniment\w*|summit\w*|forum\w*|acest\w*|asta|event|this)\b/.test(n));
    flags.gallery = /\b(poze|poza|fotograf\w*|galerie|imagini|photos|pictures|video\w*|inregistrari\w*|filmari)\b/.test(n);
    flags.when = flags.when || /\b(in ce (zi|data|luna|perioada)|pe ce data)\b/.test(n);
    const lang = toks.filter((t) => EN_MARK.has(t)).length >= 2 || /^(what|when|where|who|how|is|are|can|do|does)\b/.test(n.trim()) ? 'en' : 'ro';

    // ziua
    let day = null, dayMiss = null;
    const WFORM = { lunea: 'luni', martea: 'marti', miercurea: 'miercuri', joia: 'joi', vinerea: 'vineri', sambata: 'sambata', duminica: 'duminica' };
    const weekOf = (t) => WEEK[t] || WFORM[t] || ['miercuri', 'vineri', 'sambata', 'duminica', 'thursday', 'wednesday'].find((w) => t.length >= 6 && lev(w, t) <= 1 && WEEK[w]) && WEEK[['miercuri', 'vineri', 'sambata', 'duminica', 'thursday', 'wednesday'].find((w) => lev(w, t) <= 1)] || null;
    const wk = toks.map(weekOf).find(Boolean);
    if (wk) { const i = kb.days.findIndex((d) => norm(d.label).startsWith(wk)); if (i >= 0) day = i; else dayMiss = wk; }
    if (day === null) {
      let k = null;
      if (/\b(prima zi|prima seara|ziua 1\b|zilei 1\b|ziua intai|ziua unu|first day|day 1\b|day one|primei zile|in prima|din prima|seara de deschidere|ziua de deschidere|festivitatea de deschidere|opening day|opening night)/.test(n)) k = 0;
      else if (/\b(a doua zi|ziua 2\b|zilei 2\b|zilei a doua|ziua a doua|ziua doi|second day|day 2\b|day two|a 2 a zi|in a doua|din a doua)/.test(n)) k = 1;
      else if (/\b(a treia zi|ziua 3\b|zilei 3\b|zilei a treia|ziua a treia|ziua trei|third day|day 3\b|day three|a 3 a zi|in a treia|din a treia)/.test(n)) k = 2;
      else if (/\b(ultima zi|ultimei zile|last day|final day|in ultima|din ultima)/.test(n)) k = ix.eventDays.length - 1;
      if (k !== null) { if (ix.eventDays[k]) day = ix.eventDays[k].i; else dayMiss = 'ziua ' + (k + 1); }
    }
    if (day === null) {
      const m = n.match(/\b(\d{1,2}) (ianuarie|februarie|martie|aprilie|mai|iunie|iulie|august|septembrie|octombrie|noiembrie|decembrie)\b/) || n.match(/\b(\d{1,2})\.(\d{1,2})\b/);
      if (m) {
        const mo = isNaN(m[2]) ? MONTHS.indexOf(m[2]) + 1 : parseInt(m[2], 10), dd = parseInt(m[1], 10);
        const i = kb.days.findIndex((d) => { const p = d.date.split('-').map(Number); return p[1] === mo && p[2] === dd; });
        if (i >= 0) day = i; else dayMiss = m[0];
      }
    }
    const part = /\b(dimineata|morning)\b/.test(n) ? 'am' : /\b(dupa amiaza|dupa masa|pranz|afternoon)\b/.test(n) ? 'pm' : /\b(seara|evening)\b/.test(n) ? 'eve' : null;

    // cantitatea (bilete / persoane)
    let qty = null;
    for (let i = 0; i < toks.length && qty === null; i++) {
      const t = toks[i], v = /^\d{1,2}$/.test(t) ? parseInt(t, 10) : NUMW[t];
      if (!v || v > 30) continue;
      const prev = toks[i - 1] || '', next = toks[i + 1] || '', next2 = toks[i + 2] || '';
      if (MONTHS.includes(next) || ['ziua', 'day', 'editia', 'ora', 'orele', 'a'].includes(prev) || ['a', 'zi', 'zile', 'ani', 'days'].includes(next) && !G.persons.some((s) => hit(next2, s))) continue;
      const near = [next, next2].some((w) => G.persons.some((s) => hit(w, s)));
      if (near || (/^\d/.test(t) && (flags.price || /\b(pentru|suntem|venim|for|we are)\b/.test(n)))) qty = v;
      else if (NUMW[t] && t.length > 2 && flags.price && v > 1) qty = v;
    }
    const pkg = /\b(o zi|one day|single day|singura zi|doar o zi|pe zi|o singura)\b/.test(n) ? 'day' : /\b(deschidere|opening|club ?leader|festivitate|seara)\b/.test(n) ? 'opening' : /\b(complet|toate|full|3 zile|trei zile|intreg|all)\b/.test(n) ? 'full' : null;

    // persoane
    const cand = toks.filter((t) => t.length >= 4 && !STOP.has(t));
    const scored = ix.people.map((p) => {
      const m = p.toks.filter((pt) => pt.length >= 4 && cand.some((c) => same(c, pt)));
      const last = p.toks[p.toks.length - 1], first = p.toks[0];
      return { p, n: m.length, lastHit: m.includes(last) || (p.toks.length > 2 && m.includes(p.toks[p.toks.length - 2])), firstHit: m.includes(first) };
    }).filter((x) => x.n > 0);
    const best = Math.max(0, ...scored.map((x) => x.n));
    let persons = scored.filter((x) => x.n === best);
    if (best === 1 && persons.some((x) => x.lastHit)) persons = persons.filter((x) => x.lastHit);
    const personStrong = best >= 2 && persons.length === 1;
    persons = persons.map((x) => x.p);
    // un cuvânt obișnuit care seamănă cu un prenume nu e o persoană
    const personTok = cand.filter((c) => ix.people.some((p) => p.toks.some((pt) => pt.length >= 4 && same(c, pt))));
    const stemHit = (c) => Object.keys(G).some((g) => G[g].some((s) => !s.includes(' ') && s.length >= 4 && c.startsWith(s)));
    if (persons.length && personTok.every(stemHit)) persons = [];

    // organizații și sponsori
    const orgTok = cand.find((c) => ix.orgs.has(c) && !stemHit(c)) || toks.find((t) => t.length === 3 && ix.orgs.has(t) && !STOP.has(t) && !stemHit(t));
    const sponsorHit = ix.sponsors.find((s) => s.toks.some((st) => cand.some((c) => c === st || (flags.sponsor && same(c, st)))));
    return { n: n.trim(), toks, cand, flags, lang, day, dayMiss, part, qty, pkg, persons, personStrong, orgTok, sponsorHit };
  }

  /* ---------- răspunsuri ---------- */
  function respond(q, kb, ctx) {
    const ix = kb.__ix || (kb.__ix = buildIndex(kb));
    const a = parse(q, kb, ix), f = a.flags, p = kb.pricing, base = kb.path;
    const en = a.lang === 'en', L = (ro, e) => (en ? e : ro);
    const pk = Object.fromEntries(p.packages.map((x) => [x.id, x]));
    const maxEarly = Math.max.apply(null, p.early.map((x) => x.pct));
    const dayName = (i) => kb.days[i].label;
    const short = (t) => { const i = t.search(/[.:?!] /); const c = i >= 24 ? t.slice(0, i) : t; return c.length > 110 ? c.slice(0, 107).replace(/\s+\S*$/, '') + '…' : c; };
    const sLine = (s) => `• ${s.start}–${s.end}  ${s.kind ? s.kind + ': ' : ''}${short(s.title)}`;
    const main = (i) => kb.days[i].sessions.filter((s) => !s.minor);
    const inPart = (s) => !a.part || (a.part === 'am' ? s.start < '12:00' : a.part === 'pm' ? s.start >= '11:30' && s.start < '17:00' : s.start >= '17:00');
    const out = (intent, text, suggest, links, keep) => ({ intent, text, suggest: suggest || [], links: links || [], lang: a.lang, ctx: Object.assign({ intent }, keep || {}) });
    const contactLine = L(`${kb.email} sau ${kb.phone}`, `${kb.email} or ${kb.phone}`);
    const S = {
      program: L(['Ce a fost în prima zi?', 'Cine a vorbit joi?', 'Cine a moderat?'], ['What happened on day one?', 'Who spoke on Thursday?', 'Who moderated?']),
      price: L(['Cât costă 3 bilete?', 'Ce reduceri sunt?', 'Ce include biletul?'], ['How much for 3 tickets?', 'Any discounts?', 'What is included?']),
      next: L(['Când e ediția următoare?', 'Cum mă înscriu?', 'Cât costă?'], ['When is the next edition?', 'How do I register?', 'How much is it?']),
      start: L(['Ce a fost în prima zi?', 'Cât costă 3 bilete?', 'Cum devin sponsor?'], ['What happened on day one?', 'How much for 3 tickets?', 'How do I become a sponsor?']),
    };
    const LINK = {
      program: { label: L('Programul complet', 'Full programme'), href: base + '/program/' },
      speakers: { label: L('Toți speakerii', 'All speakers'), href: base + '/speakeri/' },
      register: { label: L('Listă de așteptare 2027', 'Join the 2027 waitlist'), href: base + '/inscriere/#lista' },
      prices: { label: L('Tarife și calculator', 'Prices and calculator'), href: base + '/inscriere/' },
      sponsor: { label: L('Cere o ofertă', 'Request an offer'), href: base + '/sponsori/#oferta' },
      contact: { label: 'Contact', href: base + '/contact/' },
      about: { label: L('Despre eveniment', 'About the event'), href: base + '/despre/' },
    };
    const unknown = (intent, what) => out(intent, L(
      `${what} nu sunt publicate încă pentru ediția ${kb.next.year}. Echipa îți răspunde direct: ${contactLine}.`,
      `That is not published yet for the ${kb.next.year} edition. The team can answer directly: ${contactLine}.`), S.start, [LINK.contact]);

    /* continuări: „și vineri?”, „dar pentru 5?”, „unde?” */
    const bare = a.toks.filter((t) => !STOP.has(t) && !['dar', 'atunci', 'iar', 'but'].includes(t));
    const strong = ['price', 'priceWeak', 'discount', 'sponsor', 'register', 'contact', 'expo', 'include', 'program', 'speak', 'moder', 'when', 'where', 'time', 'theme', 'about', 'audience', 'count'].some((g) => f[g]);
    if (ctx && !strong && !a.persons.length) {
      if (a.qty && ['price', 'price_calc', 'discount'].includes(ctx.intent)) f.price = true;
      else if (a.day !== null && ['day_who', 'day_program', 'day_where', 'day_time', 'moderators'].includes(ctx.intent)) f[ctx.intent === 'day_who' ? 'speak' : ctx.intent === 'day_where' ? 'where' : ctx.intent === 'moderators' ? 'moder' : 'program'] = true;
      else if (a.pkg && ['price', 'price_calc'].includes(ctx.intent)) { f.price = true; if (ctx.qty) a.qty = a.qty || ctx.qty; }
    }
    if (ctx && a.day === null && !a.dayMiss && ctx.day !== undefined && ctx.day !== null && bare.length <= 3 && (f.moder || f.where || f.time || (f.who && !a.persons.length)) && !f.next && !a.orgTok && !a.sponsorHit && !f.stay) a.day = ctx.day;
    if (ctx && a.qty && !a.pkg && ctx.pkg && ctx.intent === 'price_calc') a.pkg = ctx.pkg;

    /* 1. conversație */
    if (!a.toks.length) return out('empty', L('Scrie o întrebare despre program, speakeri, tarife sau înscriere.', 'Ask me about the programme, speakers, prices or registration.'), S.start);
    if (f.bot) return out('bot', L(`Sunt asistentul ${kb.name}. Nu sunt om: răspund automat, numai din datele publice ale evenimentului (program, speakeri, tarife, sponsori). Pentru orice altceva, echipa e la ${contactLine}.`,
      `I am the ${kb.name} assistant. I am not a person: I answer automatically, only from the event's public data. For anything else, reach the team at ${contactLine}.`), S.start);
    if (f.help && !strong) return out('help', L('Pot răspunde despre:\n• programul pe zile și pe sesiuni\n• speakeri: cine a vorbit, când și despre ce\n• tarife, reduceri și calculul pentru o echipă\n• înscriere și lista de așteptare 2027\n• sponsorizare și expunere de produse\n• locație, date și contact',
      'I can help with:\n• the programme by day and session\n• speakers: who spoke, when and about what\n• prices, discounts and team totals\n• registration and the 2027 waitlist\n• sponsorship and product exposure\n• venue, dates and contact'), S.start);
    if (f.hello && !strong && !a.persons.length && a.day === null) return out('hello', L(`Bună! Sunt asistentul ${kb.name}. Cu ce te ajut?`, `Hello! I am the ${kb.name} assistant. How can I help?`), S.start);
    if (f.thanks && !strong && !a.persons.length && a.day === null && !a.qty) return out('thanks', L('Cu plăcere! Dacă mai ai întrebări, sunt aici.', 'You are welcome! I am here if you have more questions.'), S.next);
    if (f.bye && !strong) return out('bye', L('O zi bună! Ne vedem la eveniment.', 'Have a great day! See you at the event.'), []);

    if (a.personStrong && !a.qty) return personAnswer();

    /* 1b. întrebări precise care conțin cuvinte înșelătoare (bilet, particip, bani) */
    if (/\b(de cand|a cata|istoric|prima editie|cate editii|how many editions)\b/.test(a.n)) f.editionAsk = true;
    if (f.bespeaker) return out('be_speaker', L(`Propunerile de speakeri se trimit echipei: ${contactLine}. Spune pe scurt tema și compania; programul ${kb.next.year} se construiește acum.`, `Speaker proposals go to the team: ${contactLine}. Share your topic and company; the ${kb.next.year} programme is being built now.`), S.next, [LINK.contact]);
    if (f.refund) return unknown('refund', L('Condițiile de anulare și de transfer al biletului', 'Cancellation and transfer terms'));
    if (f.cert) return unknown('certificate', L('Informațiile despre diplome sau certificate de participare', 'Information on certificates of attendance'));
    if (f.dress) return out('dress', L('Nu există un cod vestimentar publicat. Este un eveniment de business, deci ținuta business sau business casual e alegerea sigură.', 'No dress code is published. It is a business event, so business or business casual is a safe choice.'), S.next);
    if (f.press) return out('press', L(`Pentru acreditări de presă și interviuri, scrie echipei: ${contactLine}.`, `For press accreditation and interviews, write to the team: ${contactLine}.`), [], [LINK.contact]);
    if (f.online) return unknown('online', L('Detaliile despre transmisiune online sau înregistrări', 'Streaming or recording details'));
    if (f.stay) return unknown('stay', L('Detaliile despre cazare, parcare și transport', 'Accommodation, parking and transport details'));
    if (f.lang) return out('language', L(`Conferințele se țin în limba română; unii invitați internaționali au vorbit în engleză. Pentru traducere la ediția ${kb.next.year}, întreabă echipa: ${contactLine}.`, `Conferences are held in Romanian; some international guests spoke in English. For translation at the ${kb.next.year} edition, ask the team: ${contactLine}.`), S.next, [LINK.contact]);
    if (f.food) return out('food', L('Taxa de participare include coffee break-uri și acces la expoziția cu degustare de produse. Un prânz inclus nu apare în informațiile publicate.', 'The fee includes coffee breaks and access to the product-tasting exhibition. A lunch is not mentioned in the published information.'), S.price, [LINK.prices]);
    if (f.pay && /\b(tva|vat|factur\w*|invoice|cum platesc|cum se plateste|modalitat\w*|card\w*|transfer bancar|how do i pay)\b/.test(a.n)) return out('payment', L('Prețurile sunt în euro și nu conțin TVA. După înscriere primești pe e-mail confirmarea și factura, iar locul este rezervat după confirmarea plății.', 'Prices are in euro and exclude VAT. After registering you receive a confirmation and the invoice by e-mail; your seat is reserved once payment is confirmed.'), S.price, [LINK.prices]);
    if (f.deadline) return out('deadline', (p.deadline ? p.deadline + ' ' : '') + L(`Pentru ${kb.next.year}, termenul se anunță la deschiderea înscrierilor. Lista de așteptare îți păstrează locul în față.`, `For ${kb.next.year}, the deadline is announced when registration opens. The waitlist keeps you at the front.`), S.next, [LINK.register]);

    if (f.cls) { const s = kb.days.flatMap((d) => d.sessions.map((x) => ({ d, x }))).find((y) => /club/i.test(y.x.kind + y.x.title) || /exclusiv|invita/i.test(y.x.sub.join(' ')));
      return out('cls', L(`ClubLeaderSpace este seara exclusivă de dinaintea conferințelor, pentru sponsori, parteneri și invitați VIP.`, `ClubLeaderSpace is the exclusive evening before the conferences, for sponsors, partners and VIP guests.`) + (s ? `\n• ${s.d.label}, ${s.x.start}–${s.x.end}: ${s.x.title}` : '') + L(`\nPachetul „${pk.opening.name}” a costat ${eur(pk.opening.price)} + TVA în ${p.year}.`, `\nThe “${pk.opening.name}” package was ${eur(pk.opening.price)} + VAT in ${p.year}.`), S.price, [LINK.prices]); }
    if (f.family && !f.sponsor) return out('family', L(`${kb.name} face parte din familia FoodBiz:\n`, `${kb.name} is part of the FoodBiz family:\n`) + (kb.sisters || []).map((s) => `• ${s.name} – ${s.when}`).join('\n'), S.next);

    /* 2. bani */
    if (a.qty && (f.price || f.priceWeak || f.persons || a.pkg || f.discount)) {
      const id = a.pkg || 'full', pkg = pk[id], corp = p.corporate.filter((c) => a.qty >= c.min).reduce((m, c) => Math.max(m, c.pct), 0);
      const list = pkg.price * a.qty, tot = list * (1 - corp / 100), early = list * (1 - Math.min(corp + maxEarly, 60) / 100);
      return out('price_calc', L(
        `Pentru **${a.qty} ${a.qty === 1 ? 'participant' : 'participanți'}**, pachetul „${pkg.name}” (tarife ${p.year}):\n• Preț de listă: ${eur(list)} + TVA\n• Reducere de companie: ${corp ? corp + '%' : 'se aplică de la ' + p.corporate[0].min + ' participanți'}\n• **Total: ${eur(tot)} + TVA**\n• Cu înscriere timpurie (−${maxEarly}%): ${eur(early)} + TVA\n\nEste o estimare pe regulile din ${p.year}; oferta finală vine de la organizator.`,
        `For **${a.qty} ${a.qty === 1 ? 'participant' : 'participants'}**, “${pkg.nameEn || pkg.name}” package (${p.year} prices):\n• List price: ${eur(list)} + VAT\n• Company discount: ${corp ? corp + '%' : 'applies from ' + p.corporate[0].min + ' participants'}\n• **Total: ${eur(tot)} + VAT**\n• With early registration (−${maxEarly}%): ${eur(early)} + VAT\n\nThis is an estimate based on ${p.year} rules; the final offer comes from the organiser.`),
      L(['Dar pentru 5?', 'Și pentru o singură zi?', 'Cum mă înscriu?'], ['And for 5?', 'And for a single day?', 'How do I register?']), [LINK.prices], { qty: a.qty, pkg: id });
    }
    if (f.include && !a.qty) return out('includes', L('Taxa de participare include:\n', 'The participation fee includes:\n') + p.benefits.map((b) => '• ' + b).join('\n'), S.price, [LINK.prices]);
    if (f.discount) return out('discount', L(`Reduceri în ${p.year}:\n`, `Discounts in ${p.year}:\n`) + p.early.map((x) => `• ${x.label}: −${x.pct}%`).join('\n') + '\n' +
      p.corporate.map((c) => L(`• ${c.min}+ participanți din aceeași companie: încă −${c.pct}%`, `• ${c.min}+ participants from the same company: an extra −${c.pct}%`)).join('\n') +
      L(`\n\nCele două reduceri se adună. Spune-mi câți sunteți și calculez totalul.`, `\n\nBoth discounts add up. Tell me how many you are and I will work out the total.`), S.price, [LINK.prices]);
    if ((f.price || (f.priceWeak && !f.register && !f.why && !f.wait)) && !f.sponsor && !f.expo) {
      const one = a.pkg ? [pk[a.pkg]] : p.packages;
      return out('price', L(`Tarifele ediției ${p.year} (fără TVA):\n`, `${p.year} prices (excl. VAT):\n`) + one.map((x) => `• ${L(x.name, x.nameEn || x.name)}: **${eur(x.price)}** – ${L(x.desc, x.descEn || x.desc)}`).join('\n') +
        L(`\n\nTarifele pentru ${kb.next.year} se anunță la deschiderea înscrierilor. Spune-mi câți participanți sunteți și calculez totalul cu reducerea de companie.`,
          `\n\n${kb.next.year} prices are announced when registration opens. Tell me how many participants you are and I will calculate the total with the company discount.`), S.price, [LINK.prices]);
    }

    /* 3. persoane */
    if (a.persons.length && a.persons.length <= 4 && !(f.sponsor && a.sponsorHit)) return personAnswer();

    /* 7. numărători */
    if (f.count) {
      if (f.speak) return out('count', L(`La ediția ${kb.last.year} au fost **${kb.counts.speakers} de speakeri**.`, `There were **${kb.counts.speakers} speakers** at the ${kb.last.year} edition.`), S.program, [LINK.speakers]);
      if (/\b(zile|days)\b/.test(a.n)) return out('count', L(`Evenimentul ține **${kb.counts.days} zile**. În ${kb.last.year}: ${kb.last.dates}.`, `The event runs for **${kb.counts.days} days**. In ${kb.last.year}: ${kb.last.dates}.`), S.program, [LINK.program]);
      if (f.edition) return out('count', L(`Au fost **${kb.last.editionNum} ediții** până în ${kb.last.year}. Ediția a ${kb.next.edition}-a vine în ${kb.next.year}.`, `There have been **${kb.last.editionNum} editions** up to ${kb.last.year}. Edition ${kb.next.editionNum} comes in ${kb.next.year}.`), S.next);
      if (f.sponsor) return out('count', L(`În ${kb.last.year} au fost **${kb.counts.logos} de sponsori și parteneri**.`, `There were **${kb.counts.logos} sponsors and partners** in ${kb.last.year}.`), [], [LINK.sponsor]);
      if (f.program) return out('count', L(`În ${kb.last.year} au fost **${kb.counts.sessions} conferințe și sesiuni** în ${kb.counts.days} zile.`, `There were **${kb.counts.sessions} conferences and sessions** over ${kb.counts.days} days in ${kb.last.year}.`), S.program, [LINK.program]);
      if (/\b(particip|oameni|persoane|people|attend|vizitator|invitati)/.test(a.n)) return out('count_unknown', L(`Numărul de participanți nu este public. Ca reper: în ${kb.last.year} au fost ${kb.counts.speakers} de speakeri și ${kb.counts.logos} de sponsori și parteneri${/sold/i.test(kb.last.status) ? ', iar ediția s-a încheiat sold out' : ''}.`,
        `The number of attendees is not public. For reference: ${kb.counts.speakers} speakers and ${kb.counts.logos} sponsors and partners in ${kb.last.year}.`), S.next, [LINK.contact]);
    }

    /* 4. sponsori */
    if (f.sponsor || (a.sponsorHit && !f.speak && !f.who)) {
      if (a.sponsorHit && !/\b(devin|cum|vreau|ofert|pachet|cost|become|how)\b/.test(a.n)) {
        return out('sponsor_one', L(`**${a.sponsorHit.name}** a fost la ediția ${kb.last.year} în categoria „${a.sponsorHit.tier}”.`, `**${a.sponsorHit.name}** was listed at the ${kb.last.year} edition under “${a.sponsorHit.tier}”.`),
          L(['Cine au fost sponsorii?', 'Cum devin sponsor?'], ['Who were the sponsors?', 'How do I become a sponsor?']), [LINK.sponsor]);
      }
      if (/\b(devin|cum|vreau|ofert\w*|pachet\w*|cost\w*|pret\w*|cat|become|how|nivel\w*|package\w*)\b/.test(a.n) || a.toks.some((t) => t.startsWith('sponsoriz'))) {
        return out('sponsor_how', L(`Scrie la ${kb.email} sau sună la ${kb.phone}. Pe pagina Sponsori găsești nivelurile de parteneriat și formularul de ofertă. Prețurile pachetelor nu sunt publice: se trimit la cerere.`,
          `Write to ${kb.email} or call ${kb.phone}. The Sponsors page lists the partnership levels and an offer form. Package prices are not public; they are sent on request.`),
        L(['Cine au fost sponsorii?', 'Pot să îmi expun produsele?'], ['Who were the sponsors?', 'Can I exhibit my products?']), [LINK.sponsor]);
      }
      const media = /\bmedia\b/.test(a.n), tiers = kb.sponsors.filter((t) => (media ? /media/i.test(t.tier) : true));
      return out('sponsor_list', L(`Sponsori și parteneri ${kb.last.year}:\n`, `${kb.last.year} sponsors and partners:\n`) + tiers.map((t) => `• ${t.tier}: ${t.names.join(', ')}`).join('\n'),
        L(['Cum devin sponsor?', 'Pot să îmi expun produsele?'], ['How do I become a sponsor?', 'Can I exhibit my products?']), [LINK.sponsor]);
    }

    /* 5. organizație → cine a vorbit de acolo */
    if (a.orgTok && (f.who || f.speak || f.count || a.cand.length <= 3) && a.day === null) {
      const ppl = Array.from(ix.orgs.get(a.orgTok) || []);
      if (ppl.length) return out('org', L(`De la ${a.orgTok.toUpperCase()} am găsit în programul ${kb.last.year}:\n`, `From ${a.orgTok.toUpperCase()} in the ${kb.last.year} programme:\n`) + ppl.slice(0, 8).map((x) => `• **${x.name}** – ${x.role}`).join('\n'),
        L(['Toți speakerii', 'Ce s-a discutat în prima zi?'], ['All speakers', 'What happened on day one?']), [LINK.speakers]);
    }

    /* 6. o zi anume */
    if (a.dayMiss && (f.program || f.speak || f.who || f.where || f.time || a.cand.length <= 3)) {
      return out('day_none', L(`În ${a.dayMiss} nu a fost nimic în programul ${kb.last.year}. Zilele evenimentului: ${kb.days.map((d) => d.label).join('; ')}.`,
        `Nothing was scheduled on ${a.dayMiss} in ${kb.last.year}. Event days: ${kb.days.map((d) => d.label).join('; ')}.`), S.program, [LINK.program]);
    }
    if (a.day !== null && !f.next) {
      const d = kb.days[a.day], ses = main(a.day).filter(inPart), all = d.sessions.filter(inPart);
      const head = `**${d.label}** (${L('ediția', 'edition')} ${kb.last.year})`;
      if (f.moder) return out('moderators', head + '\n' + ses.map((s) => `• ${s.start}–${s.end}  ${short(s.title)}\n  ${L('Moderator', 'Moderator')}: ${s.moderators.length ? s.moderators.map((m) => m.replace(/ \(.*$/, '')).join(', ') : '—'}`).join('\n'), S.program, [LINK.program], { day: a.day });
      if (f.where) { const pl = Array.from(new Set(ses.map((s) => s.place).filter(Boolean))); return out('day_where', head + '\n' + (pl.length ? pl.map((x) => '• ' + x).join('\n') : '• ' + kb.last.venue), S.program, [LINK.program], { day: a.day }); }
      if (f.time) return out('day_time', head + L(`\nProgramul a început la **${all[0].start}** și s-a încheiat la **${all[all.length - 1].end}**.`, `\nThe day ran from **${all[0].start}** to **${all[all.length - 1].end}**.`), S.program, [LINK.program], { day: a.day });
      if ((f.who || f.speak) && !/\b(ce|what)\b.*\b(facut|intampl|discut|happen)/.test(a.n)) {
        return out('day_who', head + '\n' + ses.map((s) => {
          const sp = s.people.filter((y) => y.group === 'Speakeri').map((y) => y.name);
          return `• ${s.start}–${s.end}  ${short(s.title)}` + (sp.length ? `\n  ${L('Speakeri', 'Speakers')}: ${sp.join(', ')}` : '') + (s.moderators.length ? `\n  Moderator: ${s.moderators[0].replace(/ \(.*$/, '')}` : '');
        }).join('\n'), L(['Cine a moderat?', 'Și în ziua următoare?', 'Unde s-a ținut?'], ['Who moderated?', 'And the next day?', 'Where was it held?']), [LINK.program], { day: a.day });
      }
      const body = (ses.length ? ses : all).map((s) => sLine(s) + (s.place ? `\n  ${s.place}` : '')).join('\n');
      return out('day_program', head + '\n' + body + (ses.length ? L(`\n\nÎn total, ${ses.length} ${ses.length === 1 ? 'sesiune' : 'sesiuni'} în această zi.`, `\n\n${ses.length} session${ses.length === 1 ? '' : 's'} that day.`) : ''),
        L(['Cine a vorbit în ziua asta?', 'Cine a moderat?', 'Și în ziua următoare?'], ['Who spoke that day?', 'Who moderated?', 'And the next day?']), [LINK.program], { day: a.day });
    }

    /* 8. intenții generale */
    if (/\b(despre|about|pe tema)\b/.test(a.n) && !f.theme && !f.about) { const t0 = topicSearch(a, kb); if (t0) return t0; }
    if (f.editionAsk) return out('edition', L(`${kb.name} a ajuns la **${kb.last.editionNum} ediții**: cea mai recentă în ${kb.last.dates}. Ediția a ${kb.next.edition}-a vine în ${kb.next.year}.${kb.next.note ? ' ' + kb.next.note : ''}`, `${kb.name} has had **${kb.last.editionNum} editions**; the latest on ${kb.last.dates}. Edition ${kb.next.editionNum} comes in ${kb.next.year}.`), S.next);
    if (f.theme) return out('themes', L(`Temele ${kb.name}:\n`, `${kb.name} themes:\n`) + kb.themes.map((t) => '• ' + t).join('\n'), S.program, [LINK.program]);
    if (f.moder) return out('moderators', L(`Moderatorii ediției ${kb.last.year}:\n`, `${kb.last.year} moderators:\n`) + kb.days.flatMap((d) => d.sessions.filter((s) => !s.minor && s.moderators.length).map((s) => `• ${d.label}, ${s.start}: ${s.moderators.map((m) => m.replace(/ \(.*$/, '')).join(', ')}`)).join('\n'), S.program, [LINK.program]);
    if (f.speak && (f.who || /\b(lista|toti|all|care sunt|care au fost|cine sunt)\b/.test(a.n) || a.cand.length <= 2)) return out('speakers', L(`La ediția ${kb.last.year} au fost ${kb.speakers.length} speakeri, printre care:\n`, `The ${kb.last.year} edition had ${kb.speakers.length} speakers, including:\n`) + kb.speakers.slice(0, 10).map((s) => `• ${s.name}${s.role ? ' – ' + s.role : ''}`).join('\n') + L(`\n\nScrie-mi un nume sau o companie și îți spun în ce sesiune a vorbit. Speakerii ${kb.next.year} se anunță odată cu programul.`, `\n\nGive me a name or a company and I will tell you which session they spoke in. ${kb.next.year} speakers are announced with the programme.`), S.program, [LINK.speakers]);
    if (f.time && !f.when) { const eds = ix.eventDays; return out('time', L(`Orele ediției ${kb.last.year}:\n`, `${kb.last.year} hours:\n`) + eds.map((e) => `• ${e.d.label}: ${e.d.sessions[0].start}–${e.d.sessions[e.d.sessions.length - 1].end}`).join('\n') + L(`\n\nEvenimentul ține ${kb.counts.days} zile.`, `\n\nThe event runs for ${kb.counts.days} days.`), S.program, [LINK.program]); }
    if (f.why) return out('why', L(`Trei motive pentru care oamenii vin la ${kb.name}:\n• ${kb.counts.speakers} de speakeri din tot lanțul: fermieri, procesatori, retaileri, bănci, autorități\n• întâlniri directe în pauze lungi, cu produse pe masă\n• teme practice: ${kb.themes.slice(0, 3).join(', ').toLowerCase()}`, `Three reasons people come to ${kb.name}:\n• ${kb.counts.speakers} speakers from the whole chain\n• direct meetings during long breaks\n• practical topics`), S.next, [LINK.register]);
    if (f.expo) return out('expo', p.expo + L(` Detalii și pachete: ${kb.email}.`, ` Details and packages: ${kb.email}.`), L(['Cum devin sponsor?', 'Cât costă participarea?'], ['How do I become a sponsor?', 'How much is it?']), [LINK.sponsor]);
    if (f.wait || (f.register && !f.who)) return out('register', L(`Înscrierile pentru ${kb.next.year} nu sunt deschise încă. Intră pe lista de așteptare și primești primul oferta, cu tariful de înscriere timpurie. Apoi: confirmare și factură pe e-mail, iar locul se rezervă după confirmarea plății.`,
      `Registration for ${kb.next.year} is not open yet. Join the waitlist to get the offer first, with the early-registration price. Then: confirmation and invoice by e-mail, and your seat is reserved once payment is confirmed.`), S.price, [LINK.register]);
    if (f.program && !f.when && !f.where) {
      if (f.next) return out('program_next', L(`Programul ${kb.next.year} nu este publicat încă. Până atunci, programul ${kb.last.year} arată formatul:\n`, `The ${kb.next.year} programme is not published yet. Meanwhile, ${kb.last.year} shows the format:\n`) + ix.eventDays.map((e) => `• ${e.d.label}: ${main(e.i).length} ${L('sesiuni', 'sessions')}`).join('\n'), S.program, [LINK.program]);
      const topic = topicSearch(a, kb);
      if (topic) return topic;
      return out('program', L(`Programul ${kb.last.year}, pe scurt:\n\n`, `The ${kb.last.year} programme in short:\n\n`) + kb.days.map((d, i) => `**${d.label}**\n` + (main(i).length ? main(i) : d.sessions).map(sLine).join('\n')).join('\n\n'), S.program, [LINK.program]);
    }
    if (f.gallery) return out('gallery', L(`Fotografiile de la edițiile trecute sunt pe pagina Despre. Înregistrări video nu sunt publicate pe site.`, `Photos from past editions are on the About page. Video recordings are not published on the site.`), [], [LINK.about]);
    if (f.network) return out('networking', L('Networkingul e partea centrală: pauzele sunt lungi, cu expoziție și degustare, iar seara ClubLeaderSpace adună sponsorii, partenerii și invitații VIP. Vin antreprenori, retaileri, bănci, autorități și universități.', 'Networking is central: long breaks with an exhibition and tastings, plus the ClubLeaderSpace evening for sponsors, partners and VIP guests.'), S.next, [LINK.about]);
    if (f.audience) return out('audience', kb.faq[5].a, S.next, [LINK.about]);
    if (f.contact || f.team) return out('contact', L(`Echipa ${kb.name}:\n• E-mail: ${kb.email}\n• Telefon: ${kb.phone}\n`, `${kb.name} team:\n• E-mail: ${kb.email}\n• Phone: ${kb.phone}\n`) + kb.team.map((t) => `• ${t.name} – ${t.role}`).join('\n'), S.start, [LINK.contact]);
    if (f.when || f.next) {
      if (f.last && !f.next) return out('when_last', L(`Ediția a ${kb.last.edition}-a a avut loc în **${kb.last.dates}**, la ${kb.city}.`, `Edition ${kb.last.editionNum} took place on **${kb.last.dates}**, in ${kb.city}.`), S.program, [LINK.program]);
      return out('when', L(`Data ediției a ${kb.next.edition}-a nu a fost încă anunțată. Ediția ${kb.last.year} a avut loc în ${kb.last.dates}, la ${kb.city}, așa că următoarea este așteptată în **${kb.next.when}**. Pe lista de așteptare primești data imediat ce e confirmată.`,
        `The date of edition ${kb.next.editionNum} has not been announced yet. The ${kb.last.year} edition took place on ${kb.last.dates} in ${kb.city}, so the next one is expected in **${kb.next.when}**. The waitlist gets the date as soon as it is confirmed.`), S.next, [LINK.register]);
    }
    if (f.where) return out('where', L(`La ${kb.city}. În ${kb.last.year}, conferințele au fost găzduite de ${kb.last.venue} (${kb.last.address.street}). Locația ediției ${kb.next.year} se confirmă odată cu programul.`,
      `In ${kb.city}. In ${kb.last.year} the conferences were hosted by ${kb.last.venue} (${kb.last.address.street}). The ${kb.next.year} venue is confirmed with the programme.`), S.next, [LINK.about]);
    if (f.about) return out('about', kb.tagline + (kb.about && kb.about[0] ? ' ' + kb.about[0] : ''), S.start, [LINK.about]);

    if (f.edition && !f.program) return out('edition', L(`${kb.name} a ajuns la **${kb.last.editionNum} ediții**; cea mai recentă în ${kb.last.dates}. Ediția a ${kb.next.edition}-a vine în ${kb.next.year}.`, `${kb.name} has had **${kb.last.editionNum} editions**; the latest on ${kb.last.dates}.`), S.next);

    /* 9. căutare după temă în program */
    const topic = topicSearch(a, kb);
    if (topic) return topic;
    if (a.orgTok) { const ppl = Array.from(ix.orgs.get(a.orgTok) || []); if (ppl.length) return out('org', L(`De la ${a.orgTok.toUpperCase()} am găsit:\n`, `From ${a.orgTok.toUpperCase()}:\n`) + ppl.slice(0, 8).map((x) => `• **${x.name}** – ${x.role}`).join('\n'), S.program, [LINK.speakers]); }

    /* 10. nu știu, dar nu las omul în drum */
    return out('fallback', L(`La asta nu am un răspuns în datele evenimentului. Îți pot spune despre program, speakeri, tarife, înscriere, locație și sponsorizare, sau poți scrie echipei: ${contactLine}.`,
      `I do not have that in the event data. I can tell you about the programme, speakers, prices, registration, venue and sponsorship, or you can write to the team: ${contactLine}.`), S.start, [LINK.contact]);

    function personAnswer() {
      if (a.persons.length > 1 && !a.persons.every((x) => x.name === a.persons[0].name)) {
        const exact = a.persons.filter((x) => x.toks.filter((t) => a.cand.some((c) => same(c, t))).length >= 2);
        if (exact.length === 1) a.persons = exact;
      }
      const txt = a.persons.slice(0, 3).map((x) => {
        const lines = x.where.map((w) => `• ${dayName(w.di)}, ${w.s.start}–${w.s.end}: ${w.s.title}${w.s.place ? ` (${w.s.place})` : ''}${w.talk ? `\n  „${w.talk}”` : ''}`)
          .concat(x.mods.map((w) => L(`• A moderat: ${dayName(w.di)}, ${w.s.start}–${w.s.end}: ${w.s.title}`, `• Moderated: ${dayName(w.di)}, ${w.s.start}–${w.s.end}: ${w.s.title}`)));
        const head = `**${x.name}**${x.role ? ' – ' + x.role : ''}${x.team ? ` (${L('echipa evenimentului', 'event team')}: ${x.team})` : ''}`;
        return head + (lines.length ? '\n' + lines.join('\n') : L(`\nA fost speaker la ediția ${kb.last.year}; sesiunea exactă nu apare în programul publicat.`, `\nSpoke at the ${kb.last.year} edition; the exact session is not in the published programme.`));
      }).join('\n\n');
      const more = a.persons.length > 3 ? L(`\n\nMai sunt și alții cu acest nume: ${a.persons.slice(3).map((x) => x.name).join(', ')}.`, `\n\nOthers with this name: ${a.persons.slice(3).map((x) => x.name).join(', ')}.`) : '';
      return out('person', txt + more, L(['Cine a mai vorbit în aceeași zi?', 'Toți speakerii', 'Ce s-a discutat în prima zi?'], ['Who else spoke that day?', 'All speakers', 'What happened on day one?']), [LINK.speakers],
        { day: a.persons[0].where[0] ? a.persons[0].where[0].di : (a.persons[0].mods[0] ? a.persons[0].mods[0].di : null) });
    }

    function topicSearch(a2, kb2) {
      const tk = a2.cand.filter((t) => t.length >= 5 && !Object.keys(G).some((g) => ['program', 'speak', 'who', 'when', 'where'].includes(g) && G[g].some((s) => hit(t, s))));
      if (!tk.length) return null;
      const hits = [];
      kb2.days.forEach((d) => d.sessions.forEach((s) => {
        if (s.minor) return;
        const hay = words(s.title + ' ' + s.sub.join(' ') + ' ' + (s.themes || []).join(' ') + ' ' + s.people.map((x) => x.talk).join(' '));
        const score = tk.filter((t) => hay.some((h) => h.length >= 5 && (h.startsWith(t.slice(0, 6)) || t.startsWith(h.slice(0, 6))))).length;
        if (score) hits.push({ d, s, score });
      }));
      if (!hits.length) return null;
      const top = Math.max.apply(null, hits.map((h) => h.score));
      const cue = a2.flags.program || a2.flags.theme || /\b(despre|tema|topic|subiect|about)\b/.test(a2.n);
      if (!(top >= 2 || (cue && top >= 1) || (a2.cand.length <= 2 && top === tk.length))) return null;
      hits.sort((x, y) => y.score - x.score);
      return out('topic', L('Am găsit în program:\n', 'Found in the programme:\n') + hits.slice(0, 4).map((h) => `• ${h.d.label}, ${h.s.start}–${h.s.end}: ${short(h.s.title)}`).join('\n'), S.program, [LINK.program]);
    }
  }

  root.FoodAssistant = { answer: respond, norm };
})(typeof globalThis !== 'undefined' ? globalThis : this);
