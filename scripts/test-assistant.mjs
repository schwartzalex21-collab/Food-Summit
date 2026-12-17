#!/usr/bin/env node
// Testează motorul local al asistentului pe câteva sute de întrebări, pe toate cele trei evenimente.
//   node scripts/test-assistant.mjs            rezumat + eșecurile
//   node scripts/test-assistant.mjs --all      afișează fiecare întrebare
// Fiecare test verifică intenția recunoscută și, unde se poate, conținutul răspunsului
// (ziua corectă, numele speakerului, totalul calculat independent aici).
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
await import('../static/js/assistant-engine.js');
const { answer, norm } = globalThis.FoodAssistant;
const SITES = { fif: 'foodintelforum', bfs: 'bucharestfoodsummit', tifs: 'timisoarafoodsummit' };
const eur = (n) => new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' €';
const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[șş]/g, 's').replace(/[țţ]/g, 't').toLowerCase();
const typo = (w) => (w.length < 6 ? w : w.slice(0, 2) + w[3] + w[2] + w.slice(4)); // inversează două litere

/* Întrebări scrise de mână, la fel pentru toate evenimentele: [întrebare, intenție sau listă de intenții acceptate] */
const GENERAL = [
  ['salut', 'hello'], ['Bună ziua', 'hello'], ['hey', 'hello'], ['buna, am o intrebare', ['hello', 'help']],
  ['multumesc', 'thanks'], ['mersi mult', 'thanks'], ['ok, super', 'thanks'],
  ['cu ce ma poti ajuta?', 'help'], ['ce stii sa faci', 'help'], ['ce pot sa te intreb', 'help'],
  ['esti robot?', 'bot'], ['cine esti?', 'bot'], ['vorbesc cu un om?', ['bot', 'fallback', 'contact']],
  // când
  ['Când e ediția următoare?', 'when'], ['cand are loc evenimentul', 'when'], ['in ce luna e in 2027', 'when'], ['pe ce data se tine', 'when'],
  ['cand va fi urmatorul eveniment', 'when'], ['data evenimentului', 'when'], ['cand e editia din 2027?', 'when'], ['s-a anuntat data?', 'when'],
  ['cand a fost editia din 2026?', 'when_last'], ['cand a avut loc anul trecut', 'when_last'],
  // unde
  ['unde are loc?', 'where'], ['unde se tine evenimentul', 'where'], ['care e locatia', 'where'], ['adresa?', 'where'], ['in ce oras e', 'where'], ['Unde se ține?', 'where'],
  // preț
  ['cat costa?', 'price'], ['cât e biletul', 'price'], ['care sunt tarifele', 'price'], ['pret bilet', 'price'], ['cat costa participarea', 'price'],
  ['ce preturi aveti', 'price'], ['cat costa o zi', 'price'], ['cit costa biletu', 'price'], ['tarife 2026', 'price'], ['cat e taxa de participare', 'price'],
  ['aveti reduceri?', 'discount'], ['exista discount pentru firme', 'discount'], ['reducere early bird', 'discount'], ['e mai ieftin daca venim mai multi', 'discount'], ['discount corporate', 'discount'],
  ['ce include biletul?', 'includes'], ['ce beneficii am ca participant', 'includes'], ['ce primesc daca particip', ['includes', 'register']], ['ce include pretul', 'includes'],
  // înscriere
  ['cum ma inscriu?', 'register'], ['vreau sa particip', 'register'], ['cum pot participa', 'register'], ['unde ma inregistrez', 'register'], ['vreau sa vin si eu', 'register'],
  ['cum cumpar bilet', 'register'], ['lista de asteptare', 'register'], ['cum intru pe lista de asteptare', 'register'], ['cand ma pot inscrie', 'register'], ['inscriere 2027', 'register'],
  ['pana cand ma pot inscrie?', 'deadline'], ['care e termenul limita', 'deadline'],
  ['cum platesc?', 'payment'], ['primesc factura?', 'payment'], ['pretul include tva?', 'payment'], ['se poate plati cu cardul', 'payment'],
  ['pot anula biletul?', 'refund'], ['primesc banii inapoi daca nu mai vin', 'refund'],
  // sponsori
  ['cum devin sponsor?', 'sponsor_how'], ['vreau sa sponsorizez', 'sponsor_how'], ['cat costa un pachet de sponsorizare', 'sponsor_how'], ['cum pot fi partener', 'sponsor_how'], ['ce pachete de sponsorizare aveti', 'sponsor_how'],
  ['cine sunt sponsorii?', 'sponsor_list'], ['ce sponsori ati avut', 'sponsor_list'], ['parteneri media', 'sponsor_list'], ['sponsori 2026', 'sponsor_list'],
  ['pot sa imi expun produsele?', 'expo'], ['pot avea un stand?', 'expo'], ['se pot face degustari?', 'expo'], ['vreau sa aduc mostre', 'expo'],
  // contact
  ['cum va contactez?', 'contact'], ['numar de telefon', 'contact'], ['adresa de email', 'contact'], ['cine organizeaza?', 'contact'], ['cine face parte din echipa', 'contact'], ['date de contact', 'contact'],
  // conținut
  ['ce teme se discuta?', 'themes'], ['despre ce se vorbeste', 'themes'], ['care sunt subiectele', 'themes'],
  ['ce este acest eveniment?', 'about'], ['despre ce e evenimentul', 'about'], ['povesteste-mi despre eveniment', 'about'],
  ['cui se adreseaza?', 'audience'], ['pentru cine e evenimentul', 'audience'], ['cine participa?', 'audience'], ['ce fel de oameni vin', 'audience'],
  ['cati speakeri au fost?', 'count'], ['cate zile dureaza?', 'count'], ['cate editii au fost', ['count', 'edition']], ['cate sesiuni sunt', 'count'], ['cati sponsori ati avut', 'count'],
  ['cati participanti vin?', 'count_unknown'], ['cati oameni au fost anul trecut', 'count_unknown'],
  ['cine sunt speakerii?', 'speakers'], ['lista speakerilor', 'speakers'], ['ce invitati ati avut', 'speakers'], ['speakeri', 'speakers'], ['cine a vorbit?', 'speakers'],
  ['cine a moderat?', 'moderators'], ['cine modereaza conferintele', 'moderators'], ['moderatori', 'moderators'],
  ['care e programul?', 'program'], ['agenda evenimentului', 'program'], ['ce s-a discutat?', 'program'], ['programul complet', 'program'], ['ce sesiuni au fost', 'program'], ['progarmul', 'program'],
  ['ce program e in 2027', 'program_next'], ['programul editiei urmatoare', 'program_next'],
  ['la ce ora incepe?', 'time'], ['cat dureaza evenimentul', 'time'], ['pana la ce ora tine', 'time'],
  ['ce este clubleaderspace?', 'cls'], ['ce e seara vip', 'cls'], ['club leader space', 'cls'],
  ['se face networking?', 'networking'], ['pot sa cunosc alti antreprenori', 'networking'],
  ['in ce limba se tin conferintele?', 'language'], ['exista traducere in engleza', 'language'],
  ['se poate participa online?', 'online'], ['e transmis live?', 'online'], ['aveti streaming', 'online'],
  ['unde pot parca?', 'stay'], ['recomandati un hotel?', 'stay'], ['cum ajung acolo', 'stay'], ['exista cazare', 'stay'],
  ['care e tinuta?', 'dress'], ['exista dress code', 'dress'],
  ['se serveste pranzul?', 'food'], ['e cafea inclusa', ['food', 'includes']], ['aveti meniu vegetarian', 'food'],
  ['primesc diploma de participare?', 'certificate'], ['se da certificat', 'certificate'],
  ['sunt jurnalist, cum ma acreditez?', 'press'], ['acreditare presa', 'press'],
  ['cum pot fi speaker?', 'be_speaker'], ['vreau sa tin o prezentare', 'be_speaker'], ['cum devin speaker', 'be_speaker'],
  ['aveti poze de la eveniment?', 'gallery'], ['unde gasesc fotografiile', 'gallery'], ['galerie foto', 'gallery'],
  ['ce alte evenimente mai organizati?', 'family'], ['ce e foodbiz', 'family'], ['mai aveti si alte evenimente', 'family'],
  ['a cata editie este?', 'edition'], ['de cand se organizeaza', 'edition'],
  ['de ce sa vin?', 'why'], ['merita sa particip?', 'why'], ['ce castig daca vin', 'why'],
  // în afara subiectului: nu trebuie să inventeze
  ['care e capitala Frantei?', 'fallback'], ['cat e ceasul', 'fallback'], ['spune-mi o gluma', 'fallback'], ['ce parere ai despre fotbal', 'fallback'], ['2+2', 'fallback'],
  ['cine a castigat campionatul', 'fallback'], ['scrie-mi un eseu', 'fallback'], ['vremea de maine', 'fallback'], ['asdfgh', 'fallback'],
];

const ENGLISH = [
  ['When is the next edition?', 'when'], ['Where is the venue?', 'where'], ['How much is a ticket?', 'price'], ['Who are the speakers?', 'speakers'],
  ['How do I register?', 'register'], ['How can I become a sponsor?', 'sponsor_how'], ['What is included in the ticket?', 'includes'], ['Is there a discount for companies?', 'discount'],
  ['What happened on the first day?', 'day_program'], ['Who spoke on Thursday?', 'day_who'], ['Can I attend online?', 'online'], ['What is the weather like?', 'fallback'],
];


/* Al doilea set: formulări mai libere, scrise după ce motorul trecea primul set.
   Prima rulare pe ele (înainte de orice corectură) a fost măsura cinstită a acoperirii. */
const SECOND = [
  ['ce s-a facut in prima zis', 'day_program'], ['ce s-a intamplat miercuri seara', 'day_program'], ['zi-mi programul pe scurt', 'program'], ['prima zi', 'day_program'], ['joi', 'day_program'],
  ['vineri dimineata', 'day_program'], ['agenda zilei 2', 'day_program'], ['cine vorbeste in ultima zi', 'day_who'], ['programul pe zile', 'program'],
  ['cat ar costa sa vin cu echipa de 4 oameni', 'price_calc'], ['avem 6 angajati, ce discount primim', 'price_calc'], ['cat e reducerea pentru 5 persoane', 'price_calc'], ['ce reducere am daca vin cu 3 colegi', 'price_calc'],
  ['e gratis?', 'price'], ['se plateste intrarea?', 'price'], ['bilete', 'price'], ['vreau bilete', ['price', 'register']], ['care e diferenta intre pachete', 'price'], ['aveti bilete vip', ['cls', 'price']],
  ['sunt student, am reducere?', 'discount'], ['vreau factura pe firma', 'payment'], ['pot plati in rate', ['payment', 'price']],
  ['cand se deschid inscrierile', 'register'], ['ma poti anunta cand apar biletele', ['register', 'when']], ['pot veni cu un coleg', ['price_calc', 'register']], ['cine poate participa', 'audience'],
  ['care e adresa exacta', 'where'], ['in ce cladire se tine', 'where'], ['unde a fost anul trecut', 'where'],
  ['cat tine o conferinta', 'time'], ['la ce ora se termina', 'time'], ['exista pauze de cafea', ['food', 'includes']],
  ['cine e leontin dinulescu', 'person'], ['ce sponsori platinum ati avut', 'sponsor_list'], ['auchan a fost sponsor?', ['sponsor_one', 'sponsor_list']], ['ce parteneri media aveti', 'sponsor_list'],
  ['vreau sa fiu partener media', 'sponsor_how'], ['ce universitati sunt partenere', 'sponsor_list'], ['cine sustine evenimentul', 'sponsor_list'],
  ['cum pot expune la eveniment', 'expo'], ['cat costa un stand', 'expo'],
  ['numarul vostru de telefon', 'contact'], ['va pot suna?', 'contact'], ['unde va scriu', 'contact'],
  ['cate conferinte au fost', 'count'], ['cati vorbitori au fost', 'count'], ['cine a tinut prezentari', 'speakers'], ['arata-mi toti speakerii', 'speakers'], ['ce speakeri vor fi in 2027', 'speakers'],
  ['ce urmeaza in 2027', ['when', 'program_next']], ['mai tineti evenimentul si la anul?', 'when'], ['cand a fost ultima editie', 'when_last'],
  ['multumesc frumos, o zi buna', ['thanks', 'bye']], ['nu inteleg', ['help', 'fallback']], ['ajutor', 'help'], ['hello', 'hello'], ['thanks!', 'thanks'],
  ['how much are 2 tickets', 'price_calc'], ['who moderated on friday', 'moderators'], ['programme for day two', 'day_program'], ['is lunch included', ['food', 'includes']],
  ['do you have parking', 'stay'], ['when was the 2026 edition', 'when_last'], ['contact email', 'contact'], ['what are the topics', 'themes'], ['dati diplome?', 'certificate'],
  ['cum e vremea', 'fallback'], ['recomanda-mi un restaurant', 'fallback'], ['cat face 15 ori 3', 'fallback'],
];

function casesFor(site, kb) {
  const out = [];
  const add = (q, intent, includes = [], extra = {}) => out.push({ site, q, intent, includes, ...extra });
  GENERAL.forEach(([q, i]) => add(q, i));
  SECOND.forEach(([q, i]) => add(q, i, [], { set: 2 }));
  ENGLISH.forEach(([q, i]) => add(q, i, [], { lang: 'en' }));

  // zile
  const p = kb.pricing, pk = Object.fromEntries(p.packages.map((x) => [x.id, x]));
  const evDays = kb.days.map((d, i) => ({ d, i })).filter((x) => x.d.date >= kb.last.start && x.d.date <= kb.last.end);
  const ORD = [['prima zi', 'ziua 1', 'ziua intai'], ['a doua zi', 'ziua 2', 'ziua a doua'], ['a treia zi', 'ziua 3', 'ziua a treia']];
  evDays.forEach(({ d }, k) => {
    const wd = strip(d.label.split(',')[0]), [, dd, mon] = strip(d.label).match(/(\d+) (\w+)/);
    const lab = [d.label];
    if (ORD[k]) {
      add(`ce s-a facut in ${ORD[k][0]}?`, 'day_program', lab); add(`ce a fost in ${ORD[k][1]}`, 'day_program', lab); add(`ce s-a intamplat in ${ORD[k][2]}`, 'day_program', lab);
      add(`cine a vorbit in ${ORD[k][0]}`, 'day_who', lab); add(`programul din ${ORD[k][0]}`, 'day_program', lab);
    }
    add(`ce s-a discutat ${wd}?`, 'day_program', lab); add(`programul de ${wd}`, 'day_program', lab); add(`ce a fost ${wd}`, 'day_program', lab);
    add(`cine a vorbit ${wd}?`, 'day_who', lab); add(`cine vorbeste ${wd}`, 'day_who', lab); add(`speakeri ${wd}`, 'day_who', lab);
    add(`cine a moderat ${wd}`, 'moderators', lab); add(`unde s-a tinut ${wd}`, 'day_where', lab); add(`la ce ora a inceput ${wd}`, 'day_time', lab);
    add(`ce a fost pe ${dd} ${mon}`, 'day_program', lab); add(`program ${dd} ${mon}`, 'day_program', lab);
  });
  add('ce s-a facut in ultima zi', 'day_program', [evDays[evDays.length - 1].d.label]);
  add('ce a fost sambata', 'day_none'); add('programul de duminica', 'day_none');

  // speakeri care apar în program
  const seen = new Set(), ppl = [];
  kb.days.forEach((d) => d.sessions.forEach((s) => s.people.filter((x) => x.group === 'Speakeri').forEach((x) => { if (!seen.has(x.name) && x.name.split(' ').length === 2) { seen.add(x.name); ppl.push({ ...x, s, d }); } })));
  ppl.slice(0, 14).forEach((x) => {
    const last = x.name.split(' ')[1], lastN = strip(last);
    add(`cine este ${x.name}?`, 'person', [x.name]);
    add(`in ce sesiune a vorbit ${strip(x.name)}`, 'person', [x.name, x.s.start]);
    if (lastN.length >= 6) add(`cand a vorbit ${typo(lastN)}`, 'person', [last]);
    else add(`despre ce a vorbit ${x.name}`, 'person', [x.name]);
  });

  // calcule de preț, verificate independent
  const corpFor = (q) => p.corporate.filter((c) => q >= c.min).reduce((m, c) => Math.max(m, c.pct), 0);
  [1, 2, 3, 5, 7, 10].forEach((q) => {
    const full = eur(pk.full.price * q * (1 - corpFor(q) / 100)), day = eur(pk.day.price * q * (1 - corpFor(q) / 100));
    add(`cat costa ${q} bilete?`, 'price_calc', [full]); add(`suntem ${q} persoane, cat platim?`, 'price_calc', [full]);
    add(`pret pentru ${q} participanti`, 'price_calc', [full]); add(`cat costa o zi pentru ${q} persoane`, 'price_calc', [day]);
  });
  add('cat costa pentru trei colegi', 'price_calc', [eur(pk.full.price * 3 * (1 - corpFor(3) / 100))]);
  add('vrem cinci bilete, cat costa', 'price_calc', [eur(pk.full.price * 5 * (1 - corpFor(5) / 100))]);

  // sponsori după nume
  kb.sponsors.slice(0, 3).forEach((t) => { const nm = t.names[0], w = strip(nm).split(/[^a-z0-9]+/).find((x) => x.length >= 5); if (w) add(`${w} a fost sponsor?`, ['sponsor_one', 'sponsor_list'], [nm]); });
  return out;
}

/* Dialoguri: a doua și a treia întrebare se sprijină pe cea dinainte. */
function dialogs(site, kb) {
  const p = kb.pricing, pk = Object.fromEntries(p.packages.map((x) => [x.id, x]));
  const corpFor = (q) => p.corporate.filter((c) => q >= c.min).reduce((m, c) => Math.max(m, c.pct), 0);
  const day = (w) => kb.days.find((d) => strip(d.label).startsWith(w)).label;
  return [
    [{ q: 'cine a vorbit joi?', intent: 'day_who', includes: [day('joi')] }, { q: 'si vineri?', intent: 'day_who', includes: [day('vineri')] }, { q: 'cine a moderat?', intent: 'moderators', includes: [day('vineri')] }],
    [{ q: 'cat costa 3 bilete?', intent: 'price_calc', includes: [eur(pk.full.price * 3 * (1 - corpFor(3) / 100))] }, { q: 'dar pentru 5?', intent: 'price_calc', includes: [eur(pk.full.price * 5 * (1 - corpFor(5) / 100))] },
      { q: 'si pentru o zi?', intent: 'price_calc', includes: [eur(pk.day.price * 5 * (1 - corpFor(5) / 100))] }],
    [{ q: 'ce a fost in prima zi?', intent: 'day_program', includes: [] }, { q: 'si a doua zi?', intent: 'day_program', includes: [] }, { q: 'unde?', intent: 'day_where', includes: [] }],
  ].map((steps) => steps.map((s) => ({ site, ...s })));
}

const showAll = process.argv.includes('--all');
let total = 0, passed = 0, total2 = 0, passed2 = 0;
const fails = [], perSite = {};
function check(t, kb, ctx) {
  const r = answer(t.q, kb, ctx);
  const okIntent = [].concat(t.intent).includes(r.intent);
  const text = norm(r.text);
  const missing = (t.includes || []).filter((x) => !text.includes(norm(x)));
  const okLang = !t.lang || r.lang === t.lang;
  const ok = okIntent && !missing.length && okLang && r.text.length > 10;
  total++; perSite[t.site] = perSite[t.site] || [0, 0]; perSite[t.site][1]++;
  if (t.set === 2) { total2++; if (ok) passed2++; }
  if (ok) { passed++; perSite[t.site][0]++; } else fails.push({ ...t, got: r.intent, missing, text: r.text.slice(0, 140).replace(/\n/g, ' / ') });
  if (showAll) console.log(`${ok ? '✓' : '✗'} [${t.site}] ${t.q}  →  ${r.intent}`);
  return r;
}

for (const [site, folder] of Object.entries(SITES)) {
  const kb = JSON.parse(await readFile(join(ROOT, 'public', folder, 'knowledge.json'), 'utf8'));
  casesFor(site, kb).forEach((t) => check(t, kb, null));
  dialogs(site, kb).forEach((steps) => { let ctx = null; steps.forEach((t) => { ctx = check(t, kb, ctx).ctx; }); });
}

console.log(`\nAsistent local: ${passed} din ${total} întrebări trec (${(100 * passed / total).toFixed(1)}%)`);
console.log(`  din care setul al doilea (formulări libere): ${passed2}/${total2}`);
Object.entries(perSite).forEach(([s, [a, b]]) => console.log(`  ${s}: ${a}/${b}`));
if (fails.length) {
  console.log(`\nEșecuri (${fails.length}):`);
  fails.slice(0, 60).forEach((f) => console.log(`  [${f.site}] „${f.q}” așteptat ${[].concat(f.intent).join('|')}, primit ${f.got}${f.missing.length ? `, lipsește „${f.missing.join('”, „')}”` : ''}\n      ${f.text}`));
}
process.exit(fails.length ? 1 : 0);
