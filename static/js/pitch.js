// Prezentarea (/): navigare între ecrane, înainte/după, asistentul, codul QR.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // pentru capturi (filmul de rezervă): ?solo=<ecran> păstrează doar acel ecran, sus în pagină
  const solo = new URLSearchParams(location.search).get('solo');
  if (solo && document.getElementById(solo)) $$('.scene').forEach((s) => { if (s.id === solo) s.classList.add('in'); else s.remove(); });
  const scenes = $$('.scene');
  if (!scenes.length) return;

  // puncte de navigare + contor
  const dots = $('.dots');
  const counter = $('.counter');
  dots.innerHTML = scenes.map((s, i) => `<a href="#${s.id}" aria-label="${i + 1}. ${esc(s.dataset.title)}"></a>`).join('');
  let current = 0;
  const setCurrent = (i) => {
    current = i;
    $$('a', dots).forEach((a, j) => a.setAttribute('aria-current', j === i));
    counter.textContent = `${String(i + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')} · ${scenes[i].dataset.title}`;
  };
  const io = new IntersectionObserver((list) => list.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); setCurrent(scenes.indexOf(en.target)); }
    $$('video.reel', en.target).forEach((v) => (en.isIntersecting ? v.play().catch(() => {}) : v.pause()));
  }), { threshold: 0.45 });
  scenes.forEach((s) => io.observe(s));
  setCurrent(0);
  // la o adresă cu #ecran, sari direct acolo (derularea lină nu ajunge mereu la țintă la încărcare)
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (target) { const root = document.documentElement; root.style.scrollBehavior = 'auto'; target.scrollIntoView(); target.classList.add('in'); setCurrent(scenes.indexOf(target)); requestAnimationFrame(() => { root.style.scrollBehavior = ''; }); }

  // săgeți, PageUp/PageDown, spațiu (și telecomenzile de prezentare, care trimit PageDown)
  const go = (i) => { i = Math.max(0, Math.min(scenes.length - 1, i)); scenes[i].scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  document.addEventListener('keydown', (ev) => {
    if (ev.target.closest('input, textarea, select, [contenteditable]') || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (['ArrowDown', 'PageDown', ' '].includes(ev.key)) { ev.preventDefault(); go(current + 1); }
    if (['ArrowUp', 'PageUp'].includes(ev.key)) { ev.preventDefault(); go(current - 1); }
    if (ev.key === 'Home') { ev.preventDefault(); go(0); }
    if (ev.key === 'End') { ev.preventDefault(); go(scenes.length - 1); }
  });

  // înainte / după
  const ba = $('.ba');
  if (ba) {
    const range = $('input', ba);
    const set = (v) => ba.style.setProperty('--p', `${v}%`);
    range.addEventListener('input', () => set(range.value));
    const start = new URLSearchParams(location.search).get('ba'); // pentru capturi: ?ba=100 arată doar „astăzi”
    if (start !== null) { range.value = start; set(start); }
    const domains = { fif: 'foodintelforum', bfs: 'bucharestfoodsummit', tifs: 'timisoarafoodsummit' };
    $$('[data-ba]').forEach((b) => b.addEventListener('click', () => {
      $$('[data-ba]').forEach((x) => x.setAttribute('aria-selected', x === b));
      const k = b.dataset.ba;
      $('.ba-new', ba).src = `/pitch/${k}-dupa.jpg`;
      $('.ba-old', ba).src = `/pitch/${k}-inainte.jpg`;
      $('[data-ba-open]').href = `/${domains[k]}/`;
      range.value = 50; set(50);
    }));
  }

  // asistentul, direct pe pagină
  const chat = $('.chat');
  if (chat && window.FoodAssistant) {
    let kb = null; let ctx = null;
    const log = $('.chat-log', chat);
    const load = () => (kb ? Promise.resolve(kb) : fetch(chat.dataset.kb).then((r) => r.json()).then((j) => (kb = j)));
    const fmt = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    const add = (cls, html) => { const d = document.createElement('div'); d.className = `b ${cls}`; d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
    const ask = (q) => {
      q = q.trim(); if (!q) return;
      add('u', esc(q));
      const wait = add('a', '…');
      load().then(() => {
        const r = window.FoodAssistant.answer(q, kb, ctx); ctx = r.ctx;
        setTimeout(() => { wait.innerHTML = fmt(r.text) + (r.links?.length ? `<br>${r.links.slice(0, 2).map((l) => `<a href="${esc(l.href)}" target="_blank">${esc(l.label)} →</a>`).join(' ')}` : ''); log.scrollTop = log.scrollHeight; }, 350);
      }).catch(() => { wait.textContent = 'Nu pot răspunde acum.'; });
    };
    $$('.chat-chips button', chat).forEach((b) => b.addEventListener('click', () => ask(b.textContent)));
    if (location.search.includes('auto')) { ask('Ce s-a discutat în prima zi?'); setTimeout(() => ask('Cât costă 5 bilete?'), 600); }
    $('.chat-form', chat).addEventListener('submit', (ev) => { ev.preventDefault(); const i = $('input', ev.target); ask(i.value); i.value = ''; });
  }

  // codul QR spre demo (adresa publică pe Vercel; pe localhost doar adresa, fără cod)
  const qr = $('.qr');
  const urlEl = $('[data-url]');
  if (qr) {
    const url = qr.dataset.qr || `${location.origin}/`;
    const local = /localhost|127\.0\.0\.1/.test(url);
    if (urlEl) urlEl.textContent = local ? '' : url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (window.QR && !local) qr.innerHTML = window.QR.svg(url);
  }
})();
