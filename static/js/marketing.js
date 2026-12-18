// Pagina /marketing/: foaia unei postări, copierea textelor, reel-urile pornite când intră în ecran.
(() => {
  const dataEl = document.getElementById('posts-data');
  if (!dataEl) return;
  const posts = Object.fromEntries(JSON.parse(dataEl.textContent).map((p) => [p.id, p]));
  const sheet = document.getElementById('post');
  const box = sheet.querySelector('.sheet-in');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const copy = async (text, btn) => {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    const old = btn.textContent; btn.textContent = 'Copiat'; setTimeout(() => { btn.textContent = old; }, 1600);
  };

  const open = (id) => {
    const p = posts[id]; if (!p) return;
    const media = p.reel
      ? `<video src="/marketing/reels/${p.account}.mp4" poster="/marketing/reels/${p.account}.jpg" controls autoplay muted loop playsinline></video>`
      : `<img src="/marketing/posts/${p.id}.jpg" alt="${esc(p.title)}" width="1080" height="1350">`;
    const file = p.reel ? `/marketing/reels/${p.account}.mp4` : `/marketing/posts/${p.id}.jpg`;
    box.innerHTML = `<div class="pv">${media}</div><div><h2>${esc(p.title)}</h2>
<div class="meta">${p.date ? `<span>${esc(p.date)}</span>` : ''}<span>Scop: ${esc(p.goal)}</span><span>${p.reel ? 'Reel 9:16' : 'Postare 4:5'}</span></div>
<div class="cap">${esc(p.caption)}</div><p class="tags">${esc(p.tags)}</p>
<div class="acts"><button type="button" class="btn btn-dark btn-sm" data-c>Copiază textul</button><a class="btn btn-ghost btn-sm" href="${file}" download>Descarcă</a></div></div>`;
    box.querySelector('[data-c]').addEventListener('click', (ev) => copy(`${p.caption}\n\n${p.tags}`, ev.currentTarget));
    sheet.showModal();
  };

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-post]');
    if (t) { open(t.dataset.post); return; }
    const c = ev.target.closest('[data-copy]');
    if (c) copy(c.closest('article').querySelector('p').innerText, c);
  });
  sheet.addEventListener('close', () => { box.innerHTML = ''; });
  sheet.addEventListener('click', (ev) => { if (ev.target === sheet) sheet.close(); });

  // reel-urile pornesc doar când se văd, ca să nu încarce trei videoclipuri deodată
  const vids = document.querySelectorAll('.reels video');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((list) => list.forEach((en) => { if (en.isIntersecting) en.target.play().catch(() => {}); else en.target.pause(); }), { threshold: 0.4 });
    vids.forEach((v) => io.observe(v));
  }
})();
