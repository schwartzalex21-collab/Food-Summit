/* Pipeline demonstrativ: citește lead-urile salvate de formulare în acest browser. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  const api = window.FoodGroupLeads;
  const SITES = { fif: 'Food Intel Forum', bfs: 'Bucharest Food Summit', tifs: 'Timișoara Food Summit', foodbiz: 'FoodBiz' };
  const TYPES = { sponsor: 'Sponsorizare', register: 'Înscriere', waitlist: 'Listă de așteptare', contact: 'Mesaj', newsletter: 'Newsletter' };
  const NEXT = { sponsor: 'Sună în 24 h, trimite oferta', register: 'Trimite oferta cu tarif timpuriu', waitlist: 'E-mail la deschiderea înscrierilor', contact: 'Răspunde pe e-mail', newsletter: 'Intră în lista săptămânală' };
  const tbody = document.querySelector('.leads tbody'), empty = document.querySelector('[data-empty]');
  const cell = (text, small) => { const td = document.createElement('td'); td.textContent = text || '—'; if (small) { const s = document.createElement('small'); s.textContent = small; td.appendChild(s); } return td; };

  function render() {
    const leads = api.read().slice().reverse();
    tbody.textContent = '';
    leads.forEach((l) => {
      const d = l.data || {}, tr = document.createElement('tr');
      const type = document.createElement('td'), pill = document.createElement('span');
      pill.className = 'pill ' + l.type; pill.textContent = TYPES[l.type] || l.type; type.appendChild(pill);
      const interest = l.type === 'sponsor' ? [d.tier, d.budget].filter(Boolean).join(' · ') : l.type === 'register' ? [d.package, d.qty ? d.qty + ' pers.' : ''].filter(Boolean).join(' · ') : d.topic || '';
      tr.append(cell(new Date(l.at).toLocaleString('ro-RO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), cell(SITES[l.site] || l.site), type,
        cell(d.name || d.email, d.name ? d.email : ''), cell(d.company), cell(interest, d.goal || d.message || ''), cell(NEXT[l.type]));
      tbody.appendChild(tr);
    });
    empty.hidden = leads.length > 0;
    const n = (f) => leads.filter(f).length;
    const set = (k, v) => { document.querySelector(`[data-k="${k}"]`).textContent = v; };
    set('total', leads.length); set('sponsor', n((l) => l.type === 'sponsor'));
    set('register', n((l) => l.type === 'register' || l.type === 'waitlist')); set('other', n((l) => l.type === 'contact' || l.type === 'newsletter'));
  }

  document.querySelector('[data-clear]').addEventListener('click', () => { api.clear(); render(); });
  document.querySelector('[data-seed]').addEventListener('click', () => {
    // Exemple fictive, doar ca să se vadă cum arată tabelul plin.
    const now = Date.now(), h = 3600e3;
    const demo = [
      { type: 'sponsor', site: 'bfs', at: now - 2 * h, data: { name: 'Exemplu Unu', company: 'Companie Exemplu SRL', email: 'unu@exemplu.ro', tier: 'Sponsor Panel', budget: '5.000 – 10.000 €', goal: 'Întâlniri cu retaileri' } },
      { type: 'register', site: 'fif', at: now - 5 * h, data: { name: 'Exemplu Doi', company: 'Ferma Exemplu', email: 'doi@exemplu.ro', package: 'Acces complet', qty: '3' } },
      { type: 'waitlist', site: 'tifs', at: now - 26 * h, data: { email: 'trei@exemplu.ro' } },
      { type: 'newsletter', site: 'foodbiz', at: now - 30 * h, data: { email: 'patru@exemplu.ro' } },
    ].map((l) => ({ ...l, at: new Date(l.at).toISOString() }));
    localStorage.setItem(api.key, JSON.stringify(api.read().concat(demo)));
    render();
  });
  render();
});
