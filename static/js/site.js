/* Comportamentul comun al site-urilor: meniu, apariții la derulare, file, speakeri,
   căutare în program, calculator, formulare demonstrative și asistentul evenimentului.
   Fără biblioteci externe. Tot conținutul rămâne vizibil și fără JavaScript. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[șş]/g, 's').replace(/[țţ]/g, 't');
  const eur = (n) => new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' €';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EN = document.documentElement.lang === 'en';
  const money = (n) => (EN ? '€' + new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 }).format(Math.round(n)) : eur(n));

  /* Meniul de pe mobil */
  const burger = $('.burger'), nav = $('#nav');
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Închide meniul' : 'Deschide meniul');
    });
  }

  /* Apariție la derulare + cifre care numără */
  const rv = $$('.rv');
  if ('IntersectionObserver' in window && !calm) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      $$('[data-count]', en.target).forEach(countUp);
      io.unobserve(en.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach((el) => io.observe(el));
    setTimeout(() => rv.forEach((el) => el.classList.add('in')), 2500); // plasă de siguranță
  } else rv.forEach((el) => el.classList.add('in'));
  function countUp(el) {
    const end = parseInt(el.dataset.count, 10);
    if (!end || el.dataset.done) return;
    el.dataset.done = 1;
    const t0 = performance.now(), dur = 900;
    const tick = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  /* File (programul pe zile, pe homepage) */
  $$('[role="tablist"]').forEach((list) => {
    const tabs = $$('[role="tab"]', list);
    tabs.forEach((tab) => tab.addEventListener('click', () => {
      tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); const p = document.getElementById(t.getAttribute('aria-controls')); if (p) { if (on) p.removeAttribute('data-off'); else p.setAttribute('data-off', ''); } });
    }));
  });

  /* Rândul de speakeri care se derulează lateral */
  $$('[data-rail]').forEach((rail) => {
    const step = () => Math.max(260, rail.clientWidth * 0.7);
    const head = rail.previousElementSibling || document;
    const prev = $('[data-rail-prev]', head.parentElement || document), next = $('[data-rail-next]', head.parentElement || document);
    if (prev) prev.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: calm ? 'auto' : 'smooth' }));
    if (next) next.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: calm ? 'auto' : 'smooth' }));
  });

  /* Filtrul de speakeri */
  $$('[data-filter]').forEach((input) => {
    const items = $$(input.dataset.filter), out = input.parentElement.querySelector('output');
    input.addEventListener('input', () => {
      const q = norm(input.value.trim());
      let n = 0;
      items.forEach((el) => { const ok = !q || norm(el.dataset.q).includes(q); el.hidden = !ok; if (ok) n++; });
      if (out) out.textContent = n === 1 ? '1 speaker' : n + ' speakeri';
    });
  });

  /* Căutare în program: ascunde sesiunile și zilele care nu se potrivesc */
  $$('[data-search]').forEach((input) => {
    const items = $$(input.dataset.search + '[data-s]'), out = input.parentElement.querySelector('output');
    input.addEventListener('input', () => {
      const q = norm(input.value.trim());
      let n = 0;
      items.forEach((el) => { const ok = !q || norm(el.dataset.s).includes(q); el.hidden = !ok; if (ok) n++; if (q && ok) $$('details', el).forEach((d) => { d.open = true; }); });
      $$('.session.break').forEach((el) => { el.hidden = !!q; });
      $$('.day').forEach((d) => { d.hidden = !!q && !$$('.session[data-s]', d).some((x) => !x.hidden); });
      if (out) out.textContent = q ? (n === 1 ? '1 sesiune' : n + ' sesiuni') : '';
    });
  });

  /* Ziua activă în program */
  const dayLinks = $$('.daytabs .tabs a');
  if (dayLinks.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) dayLinks.forEach((t) => t.classList.toggle('on', t.getAttribute('href') === '#' + en.target.id));
    }), { rootMargin: '-30% 0px -60% 0px' });
    $$('.day').forEach((d) => io.observe(d));
  }

  /* Panoul de speaker: cine e și în ce sesiuni a vorbit */
  const sheet = $('#spk'), spkData = $('#spk-data');
  if (sheet && spkData && typeof sheet.showModal === 'function') {
    const people = JSON.parse(spkData.textContent);
    document.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-spk]');
      if (!btn) return;
      const p = people[btn.dataset.spk];
      if (!p) return;
      sheet.innerHTML = `<div class="sheet-in"><button class="sheet-x" type="button" aria-label="${EN ? 'Close' : 'Închide'}">×</button>
<div class="sheet-top"><img src="${esc(p.i)}" alt="" width="96" height="96"><div><h2>${esc(p.n)}</h2>${p.r ? `<p>${esc(p.r)}</p>` : ''}</div></div>
${p.s.length ? `<h3>${EN ? 'At the last edition' : 'La ediția trecută'}</h3><ul>${p.s.map((x) => `<li><b>${esc(x.title)}</b><span>${esc(x.d)} · ${esc(x.t)}${x.as ? ' · ' + esc(x.as) : ''}</span>${x.talk ? `<q>${esc(x.talk)}</q>` : ''}</li>`).join('')}</ul>`
    : `<h3>${EN ? 'At the last edition' : 'La ediția trecută'}</h3><p class="muted" style="margin:8px 0 0">${EN ? 'Spoke at the event; the exact session is not in the published programme.' : 'A fost speaker; sesiunea exactă nu apare în programul publicat.'}</p>`}</div>`;
      sheet.showModal();
    });
    sheet.addEventListener('click', (ev) => { if (ev.target === sheet || ev.target.closest('.sheet-x')) sheet.close(); });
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
    const read = () => priceFor(cfg, $('input[name="pkg"]:checked', box).value, Math.max(1, Math.min(30, parseInt(qty.value, 10) || 1)), parseInt($('input[name="early"]:checked', box).value, 10) || 0);
    const render = () => {
      const r = read();
      $('[data-total]', box).textContent = money(r.total);
      $('[data-list]', box).textContent = money(r.list);
      $('[data-corp]', box).textContent = r.corp ? '−' + r.corp + '%' : (EN ? 'from ' + cfg.corporate[0].min + ' participants' : 'de la ' + cfg.corporate[0].min + ' participanți');
      $('[data-early]', box).textContent = r.early ? '−' + r.early + '%' : '—';
      $('[data-save]', box).textContent = r.save ? money(r.save) : '—';
    };
    box.addEventListener('input', render);
    $$('[data-step]', box).forEach((b) => b.addEventListener('click', () => { qty.value = Math.max(1, Math.min(30, (parseInt(qty.value, 10) || 1) + parseInt(b.dataset.step, 10))); render(); }));
    const reserve = $('[data-reserve]', box);
    if (reserve) reserve.addEventListener('click', () => { // duce alegerea în formularul de mai jos
      const r = read(), form = $('form[data-lead="register"]');
      if (!form) return;
      const sel = $('select[name="package"]', form), q = $('input[name="qty"]', form);
      if (sel) sel.value = r.pkg.name;
      if (q) q.value = r.qty;
      if (form.goStep) form.goStep(2);
    });
    render();
  });

  /* Formular în doi pași */
  $$('form[data-steps]').forEach((form) => {
    const boxes = $$('[data-stepbox]', form), dots = $$('.steps i', form);
    form.goStep = (n) => { boxes.forEach((b) => { b.hidden = b.dataset.stepbox !== String(n); }); dots.forEach((d, i) => d.classList.toggle('on', i < n)); };
    const next = $('[data-next]', form), prev = $('[data-prev]', form);
    if (next) next.addEventListener('click', () => { form.goStep(2); const f = $('[data-stepbox="2"] input', form); if (f) f.focus(); });
    if (prev) prev.addEventListener('click', () => form.goStep(1));
    form.goStep(1);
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
      try { localStorage.setItem(LEADS, JSON.stringify(leads.slice(-200))); } catch (e) { /* navigare privată */ }
      const ok = form.nextElementSibling;
      form.hidden = true;
      if (ok && ok.classList.contains('form-ok')) { ok.classList.add('show'); ok.setAttribute('tabindex', '-1'); ok.focus(); }
    });
  });
  window.FoodGroupLeads = { read: readLeads, clear: () => localStorage.removeItem(LEADS), key: LEADS };

  /* ------------------------------------------------------------------------
     Asistentul evenimentului
     Mod „local” (implicit): motorul din assistant-engine.js răspunde din knowledge.json.
     Mod „claude” (ASSISTANT_MODE=claude la build): întâi /api/chat, apoi motorul local ca rezervă.
     ------------------------------------------------------------------------ */
  const panel = $('[data-ai]');
  if (!panel) return;
  const base = panel.dataset.base, evName = panel.dataset.name, mode = panel.dataset.mode, pageId = panel.dataset.page;
  let kb = null, ctx = null, history = [], built = false, log, input;
  const START_EN = ['What happened on day one?', 'How much for 3 tickets?', 'When is the next edition?', 'How do I become a sponsor?'];
  const START = {
    home: ['Ce a fost în prima zi?', 'Cât costă 3 bilete?', 'Când e ediția următoare?', 'Cum devin sponsor?'],
    program: ['Ce a fost în prima zi?', 'Cine a vorbit joi?', 'Cine a moderat vineri?', 'S-a vorbit despre finanțare?'],
    speakeri: ['Cine a vorbit joi?', 'Cine a vorbit de la Auchan?', 'Câți speakeri au fost?', 'Cum pot fi speaker?'],
    inscriere: ['Cât costă 3 bilete?', 'Ce reduceri sunt?', 'Ce include biletul?', 'Cum plătesc?'],
    sponsori: ['Cum devin sponsor?', 'Cine au fost sponsorii?', 'Pot să îmi expun produsele?', 'Câți speakeri au fost?'],
  };

  const loadKb = () => (kb ? Promise.resolve(kb) : fetch(base + '/knowledge.json').then((r) => r.json()).then((j) => (kb = j)));
  const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const scroll = () => { log.scrollTop = log.scrollHeight; };

  function bubble(role, html) {
    const el = document.createElement('div');
    el.className = 'ai-msg ' + (role === 'user' ? 'me' : 'bot');
    el.innerHTML = html;
    log.appendChild(el);
    scroll();
    return el;
  }
  function chips(list) {
    $$('.ai-chips', log).forEach((c) => c.remove());
    if (!list || !list.length) return;
    const box = document.createElement('div');
    box.className = 'ai-chips';
    list.slice(0, 4).forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => ask(t)); box.appendChild(b); });
    log.appendChild(box);
    scroll();
  }
  function show(res) {
    bubble('assistant', md(res.text));
    if (res.links && res.links.length) {
      const box = document.createElement('div');
      box.className = 'ai-links';
      box.innerHTML = res.links.slice(0, 2).map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('');
      log.appendChild(box);
    }
    chips(res.suggest);
  }
  const local = (q) => loadKb().then(() => { const r = window.FoodAssistant.answer(q, kb, ctx); ctx = r.ctx; return r; });
  function remote(q) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 25000);
    return fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site: panel.dataset.site, messages: history.slice(-12) }), signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('api'))))
      .then((j) => { clearTimeout(timer); if (!j.reply) throw new Error('gol'); return { text: j.reply, links: [], suggest: [] }; })
      .catch(() => { clearTimeout(timer); return local(q); });
  }
  function ask(q) {
    q = q.trim();
    if (!q) return;
    $$('.ai-chips', log).forEach((c) => c.remove());
    bubble('user', esc(q));
    history.push({ role: 'user', content: q });
    const wait = bubble('assistant', '<span class="ai-typing"><i></i><i></i><i></i></span>');
    const started = Date.now();
    (mode === 'claude' ? remote(q) : local(q))
      .catch(() => ({ text: EN ? 'I cannot answer right now. Write to us and a colleague will reply.' : 'Nu pot răspunde acum. Scrie-ne și îți răspunde un coleg.', links: [], suggest: [] }))
      .then((res) => setTimeout(() => { wait.remove(); show(res); history.push({ role: 'assistant', content: res.text }); }, Math.max(0, 380 - (Date.now() - started))));
  }

  function build() {
    if (built) return;
    built = true;
    panel.innerHTML = `<div class="ai-head"><span class="dot" aria-hidden="true">✦</span><div><b>${EN ? esc(evName) + ' assistant' : 'Asistentul ' + esc(evName)}</b><small>${EN ? 'Answers from the event data' : 'Răspunde din datele evenimentului'}</small></div><button type="button" aria-label="${EN ? 'Close' : 'Închide asistentul'}" data-ai-close>×</button></div>
<div class="ai-log" aria-live="polite"></div>
<form class="ai-form"><label class="sr" for="ai-q">${EN ? 'Your question' : 'Întrebarea ta'}</label><input id="ai-q" autocomplete="off" placeholder="${EN ? 'Ask anything about the event' : 'Întreabă orice despre eveniment'}" maxlength="400"><button type="submit" aria-label="${EN ? 'Send' : 'Trimite'}">↑</button></form>`;
    log = $('.ai-log', panel); input = $('#ai-q', panel);
    bubble('assistant', EN ? `Hello! I know the programme, speakers, prices and everything about registering for ${esc(evName)}. How can I help?` : `Bună! Știu programul, speakerii, tarifele și tot ce ține de înscriere la ${esc(evName)}. Cu ce te ajut?`);
    chips(EN ? START_EN : (START[pageId] || START.home));
    $('.ai-form', panel).addEventListener('submit', (ev) => { ev.preventDefault(); const v = input.value; input.value = ''; ask(v); });
    $('[data-ai-close]', panel).addEventListener('click', close);
    loadKb().catch(() => {});
  }
  const fabs = $$('[data-ai-open]');
  function open() { build(); panel.classList.add('open'); document.documentElement.classList.add('ai-open'); setTimeout(() => input && input.focus(), 60); }
  function close() { panel.classList.remove('open'); document.documentElement.classList.remove('ai-open'); const f = fabs.find((b) => b.offsetParent !== null); if (f) f.focus(); }
  fabs.forEach((b) => b.addEventListener('click', open));
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && panel.classList.contains('open')) close(); });
  if (location.hash === '#asistent') open();
})();
