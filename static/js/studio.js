// Instrumentele din /studio/: speaker nou și ofertă pentru sponsor. Totul rulează în browser.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const raw = $('#st-data'); if (!raw) return;
  const DATA = JSON.parse(raw.textContent);
  const copy = async (text, btn) => { try { await navigator.clipboard.writeText(text); const o = btn.textContent; btn.textContent = 'Copiat'; setTimeout(() => { btn.textContent = o; }, 1500); } catch { /* fără clipboard */ } };

  /* ---------- speaker nou ---------- */
  const sp = $('.sp-form');
  if (sp) {
    let photo = '';
    const ev = () => DATA[sp.ev.value];
    // fiecare previzualizare e un iframe cu exact șablonul din /css/social.css, micșorat cât încape
    const frames = $$('.frame');
    frames.forEach((f) => {
      const ifr = $('iframe', f);
      ifr.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/css/social.css"><style>html,body{height:${f.dataset.h}px}</style></head><body></body></html>`;
      ifr.style.width = `${f.dataset.w}px`; ifr.style.height = `${f.dataset.h}px`;
    });
    const fit = () => frames.forEach((f) => { const s = f.clientWidth / f.dataset.w; $('iframe', f).style.transform = `scale(${s})`; f.style.height = `${f.dataset.h * s}px`; });
    new ResizeObserver(fit).observe($('.sp-out'));

    const post = (e, v, tall) => `<div class="post speaker${tall ? ' tall' : ''}">
<div class="top"><span class="logo"><img src="${e.logo}" alt=""></span><span class="tag">Confirmat pentru ${esc(e.short)} ${e.year}</span></div>
<div class="face"${tall ? ' style="width:600px;height:600px;margin-top:120px"' : ''}>${v.i ? `<img src="${esc(v.i)}" alt="">` : ''}</div>
<h1>${esc(v.n || 'Numele speakerului')}</h1>${v.r ? `<p class="role">${esc(v.r)}</p>` : ''}${v.t ? `<q>${esc(v.t)}</q>` : ''}
<div class="bottom"><span class="cta">${tall ? 'Detalii pe site' : 'Lista de așteptare · link în bio'}</span><span class="handle">@${esc(e.handle)}</span></div></div>`;
    const linkedin = (e, v) => `${v.n || 'Numele speakerului'}${v.r ? ` (${v.r})` : ''} va fi pe scena ${e.name} ${e.year}.${v.t ? `\n\nVa vorbi despre „${v.t}”.` : ''}\n\nEdiția ${e.edition} are loc în ${e.when}, la ${e.city}. Programul complet îl anunțăm în curând; lista de așteptare e deschisă pe ${e.domain}.\n\n${e.tags}`;

    const draw = () => {
      const e = ev();
      const v = { n: sp.n.value.trim(), r: sp.r.value.trim(), t: sp.t.value.trim(), i: photo };
      frames.forEach((f) => {
        const doc = $('iframe', f).contentDocument;
        if (!doc?.body) return;
        doc.documentElement.style.setProperty('--accent', e.accent);
        doc.body.innerHTML = post(e, v, f.dataset.h === '1920');
      });
      $('[data-o="img"]').src = photo || ''; $('[data-o="img"]').style.visibility = photo ? 'visible' : 'hidden';
      $('[data-o="n"]').textContent = v.n || 'Numele speakerului';
      $('[data-o="r"]').textContent = v.r;
      $('[data-o="li"]').textContent = linkedin(e, v);
    };
    const fillPick = () => {
      const e = ev();
      sp.pick.innerHTML = `<option value="">Alege…</option>${e.speakers.map((s, i) => `<option value="${i}">${esc(s.n)}</option>`).join('')}`;
    };
    const usePick = (i) => { const s = ev().speakers[i]; if (!s) return; sp.n.value = s.n; sp.r.value = s.r; sp.t.value = s.t.length > 80 ? `${s.t.slice(0, 77).replace(/\s+\S*$/, '')}…` : s.t; photo = s.i; draw(); };

    sp.ev.addEventListener('change', () => { fillPick(); sp.pick.value = '0'; usePick(0); });
    sp.pick.addEventListener('change', () => usePick(Number(sp.pick.value)));
    ['n', 'r', 't'].forEach((k) => sp[k].addEventListener('input', draw));
    sp.f.addEventListener('change', () => {
      const file = sp.f.files[0]; if (!file) return;
      const rd = new FileReader(); rd.onload = () => { photo = rd.result; draw(); }; rd.readAsDataURL(file);
    });
    $('[data-copy]').addEventListener('click', (ev2) => copy($('[data-o="li"]').textContent, ev2.currentTarget));
    let ready = 0;
    frames.forEach((f) => $('iframe', f).addEventListener('load', () => { if (++ready === frames.length) { fit(); fillPick(); sp.pick.value = '0'; usePick(0); } }));
  }

  /* ---------- ofertă pentru sponsor ---------- */
  const of = $('.of-form');
  if (of) {
    const doc = $('.doc');
    const today = new Date().toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
    const draw = () => {
      const e = DATA.events[of.ev.value];
      const [, secName, why] = DATA.sectors.find(([v]) => v === of.sec.value);
      const tier = DATA.tiers[Number(of.tier.value)];
      const co = of.co.value.trim() || 'Compania voastră';
      const to = of.to.value.trim();
      doc.style.setProperty('--accent', e.accent);
      doc.innerHTML = `
<header class="d-top"><img src="${e.logo}" alt="${esc(e.name)}"><span>${esc(today)}</span></header>
<p class="d-kick">Propunere de parteneriat${to ? ` · în atenția: ${esc(to)}` : ''}</p>
<h1>${esc(co)}, alături de ${esc(e.name)} ${e.year}</h1>
<p class="d-lead">${esc(e.name)} ajunge în ${esc(e.when)} la ediția a ${esc(e.edition)}-a, la ${esc(e.city)}. ${esc(why)}</p>
<ul class="d-stats"><li><b>${e.last.speakers}</b>speakeri în ${e.last.year}</li><li><b>${e.last.days}</b>zile de dezbateri</li><li><b>${e.last.logos}</b>parteneri în ${e.last.year}</li><li><b>${esc(e.edition)}</b>ediția din ${e.year}</li></ul>
<section class="d-tier"><p class="d-label">Pachetul propus</p><h2>${esc(tier.name)}</h2><p>${esc(tier.pitch)}</p><ul>${tier.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></section>
<figure class="d-photo"><img src="${e.photo}" alt=""></figure>
<section class="d-partners"><p class="d-label">Au fost alături de noi în ${e.last.year}</p><div>${e.partners.map((p) => `<img src="${p.i}" alt="${esc(p.n)}">`).join('')}</div></section>
<footer class="d-foot"><div><b>Următorul pas</b><p>O discuție de 20 de minute, în care stabilim împreună investiția și detaliile pachetului.</p></div><div class="d-contact">${DATA.author ? `<b>${esc(DATA.author)}</b>` : ''}<span>${esc(e.email)}</span><span>${esc(e.phone)}</span></div></footer>`;
      document.title = `Ofertă ${co} · ${e.short} ${e.year}`;
    };
    $$('input, select', of).forEach((x) => x.addEventListener('input', draw));
    $('[data-print]').addEventListener('click', () => window.print());
    $('[data-lead]').addEventListener('click', () => {
      const KEY = 'foodgroup_leads_demo';
      let leads = []; try { leads = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* gol */ }
      const tier = DATA.tiers[Number(of.tier.value)];
      leads.push({ type: 'sponsor', site: of.ev.value, at: new Date().toISOString(), data: { name: of.to.value.trim(), company: of.co.value.trim(), tier: tier.name, goal: 'Ofertă trimisă din generator' } });
      try { localStorage.setItem(KEY, JSON.stringify(leads.slice(-200))); } catch { /* navigare privată */ }
      $('[data-done]').hidden = false;
    });
    draw();
  }
})();
