/* Comportamentul comun al site-urilor: meniu, filtru de speakeri, calculator,
   formulare demonstrative și asistentul AI. Fără biblioteci externe. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[șş]/g, 's').replace(/[țţ]/g, 't');
  const eur = (n) => new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' €';

  /* Meniul de pe mobil */
  const burger = $('.burger'), nav = $('#nav');
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Închide meniul' : 'Deschide meniul');
    });
  }

  /* Filtrul de speakeri */
  $$('[data-filter]').forEach((input) => {
    const items = $$(input.dataset.filter), out = input.parentElement.querySelector('output');
    input.addEventListener('input', () => {
      const q = norm(input.value.trim());
      let n = 0;
      items.forEach((el) => { const hit = !q || norm(el.dataset.q).includes(q); el.hidden = !hit; if (hit) n++; });
      if (out) out.textContent = n === 1 ? '1 speaker' : n + ' speakeri';
    });
  });

  /* Ziua activă în program */
  const tabs = $$('.daytabs a');
  if (tabs.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) tabs.forEach((t) => t.classList.toggle('on', t.getAttribute('href') === '#' + en.target.id)); });
    }, { rootMargin: '-30% 0px -60% 0px' });
    $$('.day').forEach((d) => io.observe(d));
  }

  /* Calculatorul de preț: reducerea de companie se adună cu cea de înscriere timpurie */
  function priceFor(cfg, pkgId, qty, earlyPct) {
    const pkg = cfg.packages.find((p) => p.id === pkgId) || cfg.packages[0];
    const corp = cfg.corporate.filter((c) => qty >= c.min).reduce((m, c) => Math.max(m, c.pct), 0);
    const list = pkg.price * qty, pct = Math.min(corp + earlyPct, 60);
    return { pkg, qty, list, corp, early: earlyPct, total: list * (1 - pct / 100), save: list * pct / 100 };
  }
  $$('[data-calc]').forEach((box) => {
    const cfg = JSON.parse($('script[type="application/json"]', box).textContent);
    const qty = $('input[name="qty"]', box);
    const render = () => {
      const r = priceFor(cfg, $('input[name="pkg"]:checked', box).value, Math.max(1, Math.min(30, parseInt(qty.value, 10) || 1)), parseInt($('input[name="early"]:checked', box).value, 10) || 0);
      $('[data-total]', box).textContent = eur(r.total);
      $('[data-list]', box).textContent = eur(r.list);
      $('[data-corp]', box).textContent = r.corp ? '−' + r.corp + '%' : 'de la 3 participanți';
      $('[data-early]', box).textContent = r.early ? '−' + r.early + '%' : '—';
      $('[data-save]', box).textContent = r.save ? eur(r.save) : '—';
    };
    box.addEventListener('input', render);
    $$('[data-step]', box).forEach((b) => b.addEventListener('click', () => { qty.value = Math.max(1, Math.min(30, (parseInt(qty.value, 10) || 1) + parseInt(b.dataset.step, 10))); render(); }));
    render();
  });

  /* Formulare demonstrative: lead-ul se păstrează doar în acest browser (vezi /pipeline/) */
  const LEADS = 'foodgroup_leads_demo';
  const readLeads = () => { try { return JSON.parse(localStorage.getItem(LEADS)) || []; } catch (e) { return []; } };
  $$('form[data-lead]').forEach((form) => {
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const data = {};
      new FormData(form).forEach((v, k) => { if (k !== 'gdpr') data[k] = String(v).slice(0, 500); });
      const leads = readLeads();
      leads.push({ type: form.dataset.lead, site: form.dataset.site, at: new Date().toISOString(), data });
      try { localStorage.setItem(LEADS, JSON.stringify(leads.slice(-200))); } catch (e) { /* mod privat */ }
      const ok = form.nextElementSibling;
      form.hidden = true;
      if (ok && ok.classList.contains('form-ok')) { ok.classList.add('show'); ok.setAttribute('tabindex', '-1'); ok.focus(); }
    });
  });
  window.FoodGroupLeads = { read: readLeads, clear: () => localStorage.removeItem(LEADS), key: LEADS };

  /* ------------------------------------------------------------------------
     Asistentul AI al evenimentului
     1) Încearcă /api/chat (Claude, cu datele evenimentului ca context).
     2) Dacă serverul nu răspunde, caută răspunsul local, în aceleași date.
     ------------------------------------------------------------------------ */
  const panel = $('[data-ai]');
  if (!panel) return;
  const site = panel.dataset.site, base = panel.dataset.base, evName = panel.dataset.name;
  let kb = null, history = [], built = false, log, input;

  const DAYS = { luni: 'luni', marti: 'marți', miercuri: 'miercuri', joi: 'joi', vineri: 'vineri' };
  const STOP = new Set('care cand unde cine este sunt pentru despre din la in si sau cu de pe ce cat cum are au fost fi mai un o ale lui lor imi mi se vreau spune zi ziua program vorbeste vorbesc eveniment evenimentul editia anul'.split(' '));

  function loadKb() {
    if (kb) return Promise.resolve(kb);
    return fetch(base + '/knowledge.json').then((r) => r.json()).then((j) => (kb = j));
  }

  function sessionLine(s) {
    return `• ${s.start}–${s.end}  ${s.kind ? s.kind + ': ' : ''}${s.title}${s.place ? ' (' + s.place + ')' : ''}`;
  }

  /** Motorul local: reguli simple peste datele evenimentului. Fără model de limbaj. */
  function localAnswer(q) {
    const n = norm(q), k = kb, p = k.pricing;
    const pk = Object.fromEntries(p.packages.map((x) => [x.id, x]));
    const num = (n.match(/(\d{1,2})\s*(bilet|persoan|participan|oameni|coleg|angajat|loc)/) || [])[1];
    const has = (...w) => w.some((x) => n.includes(x));

    // un speaker anume
    const people = new Map();
    k.speakers.forEach((s) => people.set(s.name, { name: s.name, role: s.role, where: [] }));
    k.days.forEach((d) => d.sessions.forEach((s) => s.people.forEach((x) => {
      const cur = people.get(x.name) || { name: x.name, role: x.role, where: [] };
      if (!cur.role) cur.role = x.role;
      cur.where.push({ day: d.label, s, talk: x.talk, group: x.group });
      people.set(x.name, cur);
    })));
    const tokens = n.split(/[^a-z0-9]+/).filter((t) => t.length > 3 && !STOP.has(t));
    const who = Array.from(people.values()).filter((x) => { const parts = norm(x.name).split(/\s+/); return tokens.some((t) => parts.includes(t)); });
    if (who.length && who.length <= 3) {
      return who.map((x) => `**${x.name}**${x.role ? ' – ' + x.role : ''}` + (x.where.length ? '\n' + x.where.map((w) => `• ${w.day}, ${w.s.start}–${w.s.end}: ${w.s.title}${w.talk ? '\n  „' + w.talk + '”' : ''}`).join('\n') : `\nA fost speaker la ediția ${k.last.year}.`)).join('\n\n');
    }

    if (has('pret', 'cost', 'tarif', 'bilet', 'taxa', 'bani') || num) {
      if (num) {
        const qty = parseInt(num, 10), id = has('zi ', 'o zi', 'singura zi') ? 'day' : has('deschidere', 'club') ? 'opening' : 'full';
        const r = priceFor(p, id, qty, 0), e = Math.max.apply(null, p.early.map((x) => x.pct)), r2 = priceFor(p, id, qty, e);
        return `Pentru **${qty} participanți**, pachetul „${r.pkg.name}” (tarife ${p.year}):\n• Preț de listă: ${eur(r.list)} + TVA\n• Reducere companie: ${r.corp ? r.corp + '%' : 'nu se aplică sub 3 participanți'}\n• **Total: ${eur(r.total)} + TVA**\n• Cu înscriere timpurie (−${e}%): ${eur(r2.total)} + TVA\n\nEste o estimare; oferta finală vine de la organizator.`;
      }
      return `Tarifele ediției ${p.year} (fără TVA):\n` + p.packages.map((x) => `• ${x.name}: **${eur(x.price)}** – ${x.desc}`).join('\n') + `\n\nTarifele pentru ${k.next.year} se anunță la deschiderea înscrierilor. Spune-mi câți participanți sunteți și calculez totalul cu reducerea de companie.`;
    }
    if (has('reducer', 'discount', 'early', 'timpurie', 'corporat')) {
      return `Reduceri în ${p.year}:\n` + p.early.map((x) => `• ${x.label}: −${x.pct}%`).join('\n') + '\n' + p.corporate.map((c) => `• ${c.min}+ participanți din aceeași companie: încă −${c.pct}%`).join('\n');
    }
    const day = Object.keys(DAYS).find((d) => n.includes(d));
    if (day || has('program', 'agenda', 'orar', 'sesiun', 'conferint')) {
      const days = day ? k.days.filter((d) => norm(d.label).startsWith(day)) : k.days;
      if (day && !days.length) return `În ${DAYS[day]} nu a fost nimic în program. Zilele ediției ${k.last.year}: ${k.days.map((d) => d.label).join('; ')}.`;
      if (day && has('cine', 'vorb', 'speaker')) {
        return days.map((d) => `**${d.label}** (ediția ${k.last.year})\n` + d.sessions.filter((x) => !x.minor).map((x) => {
          const sp = x.people.filter((y) => y.group === 'Speakeri').map((y) => y.name);
          return `• ${x.start}–${x.end}  ${x.title}` + (sp.length ? `\n  Speakeri: ${sp.join(', ')}` : '') + (x.moderators.length ? `\n  Moderator: ${x.moderators[0].replace(/ \(.*$/, '')}` : '');
        }).join('\n')).join('\n\n') + `\n\nDetalii: ${base}/program/`;
      }
      return `Programul ${k.last.year}${day ? '' : ' (pe scurt)'}:\n\n` + days.map((d) => `**${d.label}**\n` + d.sessions.filter((s) => day || !s.minor).map(sessionLine).join('\n')).join('\n\n') + `\n\nDetalii: ${base}/program/`;
    }
    if (has('cand', 'data', 'perioada', 'luna')) return k.faq[0].a;
    if (has('unde', 'locati', 'adresa', 'sala', 'oras')) return k.faq[1].a;
    if (has('sponsor', 'partener') && has('devin', 'cum ', 'vreau', 'ofert', 'pachet', 'cost')) return k.faq[7].a + ` Formularul de ofertă: ${base}/sponsori/#oferta`;
    if (has('sponsor', 'partener')) {
      return `Sponsori și parteneri ${k.last.year}:\n` + k.sponsors.slice(0, 6).map((t) => `• ${t.tier}: ${t.names.join(', ')}`).join('\n') + `\n\nVrei să fii sponsor în ${k.next.year}? Formularul de ofertă: ${base}/sponsori/#oferta sau ${k.email}.`;
    }
    if (has('expun', 'stand', 'degust', 'mostre', 'produs')) return p.expo;
    if (has('includ', 'benefici', 'primesc', 'acces')) return 'Taxa de participare include:\n' + p.benefits.map((b) => '• ' + b).join('\n');
    if (has('inscri', 'inregistr', 'particip', 'rezerv', 'loc')) return k.faq[8].a + ` Lista de așteptare pentru ${k.next.year}: ${base}/inscriere/#lista`;
    if (has('contact', 'telefon', 'email', 'mail', 'sun', 'scri')) return `Echipa ${k.name}:\n• E-mail: ${k.email}\n• Telefon: ${k.phone}\n` + k.team.map((t) => `• ${t.name} – ${t.role}`).join('\n');
    if (has('speaker', 'vorbit', 'invitat', 'cine')) {
      return `La ediția ${k.last.year} au fost ${k.speakers.length} speakeri, printre care:\n` + k.speakers.slice(0, 10).map((s) => `• ${s.name}${s.role ? ' – ' + s.role : ''}`).join('\n') + `\n\nLista completă: ${base}/speakeri/. Scrie-mi un nume și îți spun în ce sesiune a vorbit.`;
    }
    // căutare după temă în titlurile sesiunilor
    const hits = [];
    k.days.forEach((d) => d.sessions.forEach((s) => { const t = norm(s.title + ' ' + s.sub.join(' ') + ' ' + s.people.map((x) => x.talk).join(' ')); const score = tokens.filter((x) => t.includes(x.slice(0, 6))).length; if (score) hits.push({ d, s, score }); }));
    if (hits.length) {
      hits.sort((a, b) => b.score - a.score);
      return 'Am găsit în program:\n' + hits.slice(0, 4).map((h) => `• ${h.d.label}, ${h.s.start}–${h.s.end}: ${h.s.title}`).join('\n') + `\n\nDetalii: ${base}/program/`;
    }
    return `Nu am găsit asta în datele evenimentului. Pot răspunde despre program, speakeri, tarife și reduceri, locație, înscriere și sponsorizare. Pentru orice altceva: ${k.email} sau ${k.phone}.`;
  }

  function md(text) {
    const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return esc.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])(\/[a-z0-9\-/#]+)/g, '$1<a href="$2">$2</a>');
  }
  function add(role, text, source) {
    const el = document.createElement('div');
    el.className = 'ai-msg ' + (role === 'user' ? 'me' : 'bot');
    if (role === 'user') el.textContent = text; else el.innerHTML = md(text) + (source ? `<small>${source}</small>` : '');
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function ask(q) {
    q = q.trim();
    if (!q) return;
    add('user', q);
    $('.ai-chips', panel).hidden = true;
    history.push({ role: 'user', content: q });
    const wait = add('assistant', '');
    wait.innerHTML = '<span class="ai-typing"><i></i><i></i><i></i></span>';
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 25000);
    fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site, messages: history.slice(-12) }), signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('api ' + r.status))))
      .then((j) => { if (!j.reply) throw new Error('fără răspuns'); return { text: j.reply, source: 'Răspuns generat de Claude din datele evenimentului' }; })
      .catch(() => loadKb().then(() => ({ text: localAnswer(q), source: 'Răspuns din datele site-ului (mod fără conexiune la model)' })))
      .catch(() => ({ text: 'Nu pot răspunde acum. Scrie-ne și îți răspunde un coleg.', source: '' }))
      .then((res) => {
        clearTimeout(timer);
        wait.remove();
        add('assistant', res.text, res.source);
        history.push({ role: 'assistant', content: res.text });
      });
  }

  function build() {
    if (built) return;
    built = true;
    panel.innerHTML = `<div class="ai-head"><span class="dot" aria-hidden="true">✦</span><div><b>Asistentul ${evName}</b><small>Răspunde din program, speakeri și tarife</small></div><button type="button" aria-label="Închide asistentul" data-ai-close>×</button></div>
<div class="ai-log" aria-live="polite"></div>
<div class="ai-chips"></div>
<form class="ai-form"><label class="sr" for="ai-q">Întrebarea ta</label><input id="ai-q" autocomplete="off" placeholder="Scrie o întrebare…" maxlength="400"><button type="submit" aria-label="Trimite">↑</button></form>`;
    log = $('.ai-log', panel); input = $('#ai-q', panel);
    add('assistant', `Bună! Sunt asistentul ${evName}. Întreabă-mă despre program, speakeri, tarife sau înscriere.`);
    ['Cine vorbește joi?', 'Cât costă 3 bilete?', 'Când e ediția următoare?', 'Cum devin sponsor?'].forEach((t) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
      b.addEventListener('click', () => ask(t));
      $('.ai-chips', panel).appendChild(b);
    });
    $('.ai-form', panel).addEventListener('submit', (ev) => { ev.preventDefault(); const v = input.value; input.value = ''; ask(v); });
    $('[data-ai-close]', panel).addEventListener('click', close);
    loadKb().catch(() => {});
  }
  const fab = $('[data-ai-open]');
  function open() { build(); panel.classList.add('open'); if (fab) fab.hidden = true; setTimeout(() => input && input.focus(), 50); }
  function close() { panel.classList.remove('open'); if (fab) { fab.hidden = false; fab.focus(); } }
  if (fab) fab.addEventListener('click', open);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && panel.classList.contains('open')) close(); });
  if (location.hash === '#asistent') open();
})();
