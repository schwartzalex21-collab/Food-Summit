// Planul SEO + GEO pe 90 de zile (/plan-seo-geo/).
import { esc, page, DEMO_ORIGIN } from './lib.mjs';

const PHASES = [
  { days: 'Zilele 1–30', name: 'Fundația tehnică', goal: 'Google și asistenții AI văd site-uri corecte, rapide și legate între ele.', items: [
    ['Lansarea noilor site-uri', 'Cu adrese permanente (/program/, /inscriere/) și redirecționări 301 de la cele vechi, ca să nu se piardă nimic din ce e deja indexat.'],
    ['Curățarea indexului', 'Bucharest Food Summit are 68 de pagini în sitemap, inclusiv „acasa-2”, „contact-2” și „pagina-meniu-footer”. Edițiile vechi se mută într-o arhivă pe ani; restul se redirecționează.'],
    ['Măsurare', 'Google Search Console și Bing Webmaster Tools pentru toate cele patru domenii, GA4 cu trei conversii: listă de așteptare, înscriere, cerere de sponsorizare. Pe site-urile de eveniment nu am găsit niciun cod de analiză.'],
    ['Date structurate', 'Event, Person, Organization, FAQPage și BreadcrumbList pe evenimente; NewsArticle cu autor real pe FoodBiz. Sunt deja generate în concept.'],
    ['Fișiere pentru AI', 'llms.txt pe fiecare domeniu și robots.txt care numește explicit GPTBot, ClaudeBot, PerplexityBot și Google-Extended.'],
    ['Corecturi rapide pe site-urile actuale', 'Până la lansare: limba paginii, meta description, data din 2024 din descrierea BFS, bannerul rupt din FoodBiz, subsolul „Proudly powered by”.'],
  ] },
  { days: 'Zilele 31–60', name: 'Conținut care răspunde la întrebări', goal: 'Fiecare întrebare pe care o pune un participant sau un sponsor are o pagină care îi răspunde direct.', items: [
    ['Arhiva edițiilor', 'O pagină pe an pentru fiecare eveniment: program, speakeri, fotografii, concluzii. Astăzi există galerii foto fără niciun text.'],
    ['Pagini de speaker', 'Pentru speakerii care revin (rectori, antreprenori, oficiali): cine sunt, la ce ediții au vorbit, interviul din FoodBiz. Numele lor sunt căutate; azi apar doar ca imagini.'],
    ['Autori reali în FoodBiz', 'Ultimele 40 de articole sunt semnate toate „Food Biz”. Semnătura unui jurnalist, cu pagină de autor, este un semnal de încredere pentru Google și pentru modelele AI.'],
    ['Pagini-pilon în FoodBiz', 'Ghiduri actualizate lunar pe temele cu cerere constantă: fonduri europene pentru agricultură, credite pentru fermieri, topuri de retail. Fiecare trimite spre conferința care tratează tema.'],
    ['Interviu → eveniment', 'Fiecare interviu cu un speaker se încheie cu sesiunea la care vorbește și cu un buton spre înscriere. Fiecare pagină de sesiune trimite înapoi la interviu.'],
    ['Newsletter săptămânal', 'Abonare din fiecare articol; calendarul evenimentelor apare în fiecare ediție.'],
  ] },
  { days: 'Zilele 61–90', name: 'Autoritate și citări', goal: 'Când cineva întreabă un asistent AI despre evenimente de agribusiness în România, răspunsul vă numește.', items: [
    ['Partenerii media', 'Cel puțin zece publicații și posturi de radio sunt deja parteneri la fiecare eveniment. Fiecare primește un text scurt și un link corect spre pagina ediției, nu doar un logo.'],
    ['Universitățile-gazdă', 'USAMV, ASAS, ASE, UVT, UPT, USVT: o știre pe site-ul fiecăreia, cu link spre eveniment. Site-urile universităților sunt surse de încredere.'],
    ['Date proprii, citabile', 'Un sondaj scurt printre participanți, publicat ca „Barometrul industriei alimentare”. Cifrele originale sunt printre cele mai citate tipuri de conținut, de presă și de AI.'],
    ['Video cu transcriere', 'Înregistrările conferințelor pe YouTube, cu transcriere și capitole, legate din pagina sesiunii.'],
    ['Profiluri de entitate', 'Pagini LinkedIn de eveniment, fișe Wikidata pentru cele trei evenimente și pentru FoodBiz, aceleași nume și date peste tot.'],
    ['Monitorizare AI', 'Setul de întrebări-test de mai jos, rulat lunar în ChatGPT, Gemini, Perplexity și Claude, cu notarea surselor citate.'],
  ] },
];

const KEYWORDS = [
  ['Food Intel Forum', 'conferință agribusiness București · forum industria alimentară · eveniment retail HoReCa primăvara', 'Acasă, Program, Despre'],
  ['Bucharest Food Summit', 'summit industria alimentară România · conferință agroalimentară București · eveniment „de la furcă la furculiță”', 'Acasă, Program, Speakeri'],
  ['Timișoara Food Summit', 'conferință agribusiness Timișoara · eveniment industria alimentară Banat · summit retail vestul României', 'Acasă, Program'],
  ['Toate evenimentele', '„[nume eveniment] 2027” · „[nume] program” · „[nume] bilete / preț / înscriere” · „[nume] speakeri”', 'Înscriere, Program, Speakeri'],
  ['Sponsori', 'sponsorizare conferință agribusiness · expunere produse eveniment retail · parteneriat eveniment industria alimentară', 'Sponsori'],
  ['FoodBiz', 'știri agribusiness · fonduri europene agricultură · credite fermieri · top retaileri România · interviuri antreprenori alimentar', 'Pagini-pilon, secțiuni'],
];

const WEEKS = [
  ['1', 'Lansare: „Ce se schimbă pe site-urile evenimentelor”', 'Toate', 'Newsletter, LinkedIn'],
  ['2', 'Recapitularea ediției 2026, Timișoara Food Summit', 'TiFS', 'Parteneri media din vest'],
  ['3', 'Ghid: fonduri europene pentru procesatori în 2027', 'BFS', 'Pagină-pilon, newsletter'],
  ['4', 'Interviu cu un speaker 2026 + anunțul listei de așteptare', 'FIF', 'LinkedIn, e-mail către participanții 2026'],
  ['5', 'Top: cei mai mari retaileri din România', 'BFS', 'Presă economică'],
  ['6', 'Recapitularea ediției 2026, Bucharest Food Summit', 'BFS', 'Universități partenere'],
  ['7', 'Ghid: credite și garanții pentru fermieri', 'FIF', 'Pagină-pilon'],
  ['8', 'Anunț: data și locația Food Intel Forum 2027', 'FIF', 'Toate canalele, comunicat'],
  ['9', 'Interviu cu un sponsor: ce a obținut din parteneriat', 'Toate', 'Pagina Sponsori, LinkedIn'],
  ['10', 'Barometrul industriei alimentare: rezultatele sondajului', 'Toate', 'Comunicat, presă'],
  ['11', 'Primii speakeri confirmați pentru 2027', 'FIF', 'E-mail către lista de așteptare'],
  ['12', 'Deschiderea înscrierilor timpurii', 'FIF', 'E-mail, remarketing, parteneri'],
];

const GEO = [
  'Răspunsul vine primul: fiecare pagină începe cu o propoziție care spune ce, când, unde și pentru cine.',
  'Întrebări reale ca subtitluri: „Cât costă participarea?”, nu „Tarife”.',
  'Fapte, nu superlative: date, locații, prețuri și nume complete, scrise ca text, nu în imagini.',
  'Aceleași nume și date pe site, în llms.txt, pe LinkedIn și în comunicate.',
  'Date structurate pe fiecare pagină, validate la fiecare lansare.',
  'Autor și dată vizibile pe fiecare articol, plus data ultimei actualizări.',
  'Crawlerele AI au acces: nimic blocat în robots.txt, niciun conținut ascuns în JavaScript.',
  'Pagini rapide: crawlerele AI au timp limitat pentru fiecare pagină.',
  'Citări din surse terțe: presă, universități, parteneri. Modelele au încredere în ce confirmă mai multe surse.',
  'Verificare lunară: aceleași întrebări, la aceiași patru asistenți AI, cu rezultatele notate.',
];

const PROMPTS = [
  'Ce evenimente de agribusiness au loc în România în 2027?',
  'Care sunt cele mai importante conferințe din industria alimentară din București?',
  'Când are loc Bucharest Food Summit și cât costă un bilet?',
  'Ce conferințe de retail și HoReCa sunt în Timișoara?',
  'Cine a vorbit la Food Intel Forum 2026?',
  'Unde pot să îmi expun produsele alimentare în fața retailerilor din România?',
  'Ce reviste de business acoperă agricultura și industria alimentară în România?',
  'Cum pot sponsoriza o conferință de agribusiness în România?',
];

const REDIRECTS = [
  ['/program-2026/', '/program/'], ['/inregistrare-2026/', '/inscriere/'], ['/despre-2026/', '/despre/'], ['/contact-2/ · /contact-2023/', '/contact/'],
  ['/acasa-2/', '/'], ['/program-2024/ · /despre-2024/', '/editii/2024/'], ['/galerie-foto-2024/', '/editii/2024/#galerie'], ['/participa-2021/ · /participa-2022-2/', '/inscriere/'],
];

const KPIS = [
  ['Vizibilitate', 'Afișări și clicuri din Search Console, pe interogări fără numele brandului', 'Lunar'],
  ['Conversii', 'Înscrieri pe lista de așteptare, cereri de sponsorizare, abonări la newsletter', 'Săptămânal'],
  ['Citări AI', 'În câte dintre cele 8 întrebări-test apare fiecare site, în fiecare asistent', 'Lunar'],
  ['Sănătate tehnică', 'Pagini indexate față de pagini trimise, erori de date structurate, Core Web Vitals', 'Lunar'],
  ['Familie', 'Trafic trimis de FoodBiz către evenimente și invers', 'Lunar'],
];

export async function render({ events }) {
  const table = (head, rows) => `<div style="overflow-x:auto"><table class="pl"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${i === 0 ? ' class="k"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const body = `<main id="continut">
<section class="pagehead"><div class="wrap">
<nav aria-label="Ești aici"><ol class="crumbs"><li><a href="/">Prezentare</a></li><li>Plan SEO + GEO</li></ol></nav>
<p class="eyebrow">Marketing · 90 de zile</p>
<h1 class="h-xl" style="font-size:clamp(38px,6vw,78px)">Planul SEO + GEO</h1>
<p class="lead">Cum ajung cele patru site-uri să fie găsite în Google și citate de ChatGPT, Gemini, Perplexity și Claude. Trei luni, trei faze, rezultate măsurabile.</p>
</div></section>

<section class="section"><div class="wrap split top">
<div><p class="eyebrow">Ideea</p><h2 class="h-lg">Revista aduce audiența. Evenimentele o transformă în venit.</h2>
<p class="lead" style="margin-top:14px">FoodBiz publică zilnic și are o arhivă de aproape două mii de știri. Evenimentele au speakeri căutați și bilete de până la 1.795 €. Astăzi, cele două jumătăți aproape că nu se leagă.</p></div>
<div class="card"><span class="num">Două discipline</span><h3>SEO și GEO, pe scurt</h3><p><strong>SEO</strong> înseamnă să apari în rezultatele Google când cineva caută un eveniment sau o temă.</p><p><strong>GEO</strong> (optimizare pentru motoare generative) înseamnă să fii sursa pe care o citează un asistent AI când cineva îi pune aceeași întrebare. Se câștigă cu fapte clare, date structurate și confirmări din alte surse.</p></div>
</div></section>

${PHASES.map((ph, n) => `<section class="section${n % 2 === 0 ? ' alt' : ''}"><div class="wrap">
<div class="head"><div><p class="eyebrow">Faza ${n + 1} · ${ph.days}</p><h2 class="h-lg">${esc(ph.name)}</h2><p class="lead" style="margin-top:12px">${esc(ph.goal)}</p></div></div>
<div class="cards">${ph.items.map(([t, d], i) => `<article class="card"><span class="num">${n + 1}.${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`).join('')}</div>
</div></section>`).join('\n')}

<section class="section"><div class="wrap">
<div class="head"><div><p class="eyebrow">Cuvinte-cheie</p><h2 class="h-lg">Pe ce interogări țintim</h2><p class="lead" style="margin-top:12px">Lista de pornire. Volumele și pozițiile actuale se citesc din Search Console în prima săptămână; până atunci nu inventăm cifre.</p></div></div>
${table(['Site', 'Interogări-țintă', 'Pagini'], KEYWORDS)}
</div></section>

<section class="section alt"><div class="wrap">
<div class="head"><div><p class="eyebrow">Calendar editorial</p><h2 class="h-lg">12 săptămâni de conținut</h2><p class="lead" style="margin-top:12px">Un material principal pe săptămână în FoodBiz, fiecare legat de un eveniment. Știrile zilnice continuă ca până acum.</p></div></div>
${table(['Săpt.', 'Material principal', 'Trimite spre', 'Distribuție'], WEEKS)}
</div></section>

<section class="section"><div class="wrap split top">
<div><p class="eyebrow">Lista de verificare GEO</p><h2 class="h-lg">Zece reguli pentru a fi citat de AI</h2></div>
<ol class="geo">${GEO.map((g) => `<li>${esc(g)}</li>`).join('')}</ol>
</div></section>

<section class="section dark"><div class="wrap split top">
<div><p class="eyebrow">Întrebări-test</p><h2 class="h-lg">Cum verificăm că funcționează</h2><p class="lead" style="margin-top:14px">Aceleași opt întrebări, puse lunar la patru asistenți AI. Notăm dacă apare site-ul, ce spune despre el și ce surse citează.</p></div>
<ol class="geo" style="--line:#3a302a">${PROMPTS.map((g) => `<li>${esc(g)}</li>`).join('')}</ol>
</div></section>

<section class="section"><div class="wrap">
<div class="head"><div><p class="eyebrow">Măsurare</p><h2 class="h-lg">Ce urmărim</h2><p class="lead" style="margin-top:12px">Valorile de pornire se iau din Search Console și GA4 după instalare. Țintele se stabilesc pe baza lor, nu din estimări.</p></div></div>
${table(['Indicator', 'Cum se măsoară', 'Ritm'], KPIS)}
</div></section>

<section class="section alt"><div class="wrap">
<div class="head"><div><p class="eyebrow">Anexă tehnică</p><h2 class="h-lg">Harta de redirecționări</h2><p class="lead" style="margin-top:12px">Exemple pentru Bucharest Food Summit. Aceeași regulă se aplică pe toate cele trei domenii.</p></div></div>
${table(['Adresa veche', 'Adresa nouă (301)'], REDIRECTS)}
</div></section>

<footer class="footer" style="padding-bottom:64px"><div class="wrap"><div class="legal" style="margin-top:0;border:0;padding:0"><span>Plan propus în cadrul conceptului de redesign. Observațiile despre site-urile actuale sunt din 17 decembrie 2026.</span><span><a href="/">Înapoi la prezentare</a></span></div></div></footer>
</main>
<style>
.pl{width:100%;border-collapse:collapse;font-size:16px;min-width:640px;background:var(--card);border-radius:var(--radius);overflow:hidden}
.pl th{text-align:left;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#fff;background:var(--ink);padding:13px 18px}
.pl td{padding:14px 18px;border-bottom:1px solid var(--line);vertical-align:top}
.pl td.k{font-weight:800;white-space:nowrap}
.geo{margin:0;padding:0;list-style:none;counter-reset:g}
.geo li{counter-increment:g;position:relative;padding:14px 0 14px 54px;border-top:1px solid var(--line)}
.geo li::before{content:counter(g,decimal-leading-zero);position:absolute;left:0;top:12px;font-weight:850;font-stretch:78%;font-size:24px;color:var(--brand)}
</style>`;
  return {
    'plan-seo-geo/index.html': page({ title: 'Plan SEO + GEO pe 90 de zile – familia FoodBiz', desc: 'Plan în trei faze pentru ca Food Intel Forum, Bucharest Food Summit, Timișoara Food Summit și FoodBiz să fie găsite în Google și citate de asistenții AI.', canonical: `${DEMO_ORIGIN || 'http://localhost:3000'}/plan-seo-geo/`, siteName: 'Familia FoodBiz – concept de redesign', ogImage: `${DEMO_ORIGIN}/og.jpg`, body }),
  };
}
