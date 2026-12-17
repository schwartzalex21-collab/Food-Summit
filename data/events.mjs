// Date editoriale pentru cele trei evenimente.
// Tot ce e factual (date, locații, prețuri, reduceri, contacte) vine de pe site-urile actuale, ediția 2026.
// Ce NU se știe încă (datele 2027, numărul de participanți, conținutul pachetelor de sponsorizare)
// e marcat explicit cu `todo` și apare în pagini ca „de confirmat”.

const PHONE = '+40 755 135 000';

const BENEFITS = [
  'Acces la conferințele și sesiunile din ziua (zilele) de participare',
  'Materialele din prezentări',
  'Badge și materiale de identificare',
  'Coffee break-uri, expoziție și degustare de produse',
  'Networking cu antreprenori, autorități centrale și locale, mediul academic și instituții europene',
  'Întâlniri directe cu speakerii prezenți la conferințe',
];

export const FAMILY = [
  { key: 'fif', short: 'Food Intel Forum', path: '/foodintelforum/', when: 'mai · București' },
  { key: 'bfs', short: 'Bucharest Food Summit', path: '/bucharestfoodsummit/', when: 'septembrie · București' },
  { key: 'tifs', short: 'Timișoara Food Summit', path: '/timisoarafoodsummit/', when: 'noiembrie · Timișoara' },
  { key: 'foodbiz', short: 'Revista FoodBiz', path: '/foodbiz/', when: 'zilnic · online' },
];

export const EVENTS = {
  fif: {
    key: 'fif',
    moments: ['gallery/08.webp', 'gallery/03.webp', 'gallery/14.webp'],
    name: 'Food Intel Forum',
    short: 'FIF',
    path: '/foodintelforum',
    prod: 'https://foodintelforum.ro',
    email: 'contact@foodintelforum.ro',
    phone: PHONE,
    city: 'București',
    accent: '#2f9e44',
    accentName: 'verde',
    heroImg: 'gallery/12.webp',
    aboutImg: 'gallery/07.webp',
    tagline: 'Evenimentul de business al primăverii pentru agribusiness, producție alimentară și băuturi, retail și HoReCa.',
    lead: 'Trei zile în care fermieri, procesatori, retaileri, bancheri, rectori și decidenți publici stau la aceeași masă și pleacă cu contacte, parteneriate și contracte.',
    about: [
      'Food Intel Forum este forumul de primăvară al industriei agroalimentare din România. Acoperă tot lanțul: agribusiness, producție alimentară și de băuturi, retail și HoReCa.',
      'Formatul combină conferințe cu moderatori și „generatori de dezbatere”, o seară exclusivă ClubLeaderSpace pentru sponsori, parteneri și VIP și o expoziție cu degustare, în care producătorii își pun produsele direct în fața cumpărătorilor.',
      'Ediția 2026 s-a ținut la Universitatea de Științe Agronomice și Medicină Veterinară din București și s-a încheiat sold out.',
    ],
    themes: ['Finanțare și fonduri europene', 'Optimizarea marjelor de la producție la retail', 'Sustenabilitate și profitabilitate în FMCG', 'AI și tehnologie în business', 'Branduri naționale și regionale', 'Import, export și nearshoring'],
    last: {
      edition: 'IX', editionNum: 9, year: 2026,
      dates: '6–8 mai 2026', start: '2026-05-06', end: '2026-05-08',
      venue: 'Universitatea de Științe Agronomice și Medicină Veterinară din București',
      venueShort: 'USAMV București',
      address: { street: 'Bulevardul Mărăști 59', locality: 'București', country: 'RO' },
      status: 'Sold out',
    },
    next: {
      edition: 'X', editionNum: 10, year: 2027,
      when: 'mai 2027', start: null, end: null, // todo: data exactă nu e anunțată
      note: 'Ediție aniversară: 10 ani de Food Intel Forum.',
    },
    pricing: {
      year: 2026,
      deadline: 'Termen-limită de înregistrare în 2026: 20 aprilie.',
      packages: [
        { id: 'full', name: 'Acces complet', desc: 'Toate evenimentele, 3 zile', price: 1495, extras: ['Goodie bag de la parteneri și sponsori'] },
        { id: 'opening', name: 'Seara de deschidere', desc: 'Festivitatea de deschidere, alături de sponsori și VIP', price: 695 },
        { id: 'day', name: 'O zi de conferințe', desc: 'Una dintre cele două zile de conferințe', price: 495 },
      ],
      early: [{ label: 'Înscriere timpurie, primul val', pct: 15 }, { label: 'Înscriere timpurie, al doilea val', pct: 10 }],
      corporate: [{ min: 3, pct: 5 }, { min: 5, pct: 10 }, { min: 7, pct: 15 }],
      benefits: BENEFITS,
      expo: 'Participanții își pot expune gratuit mostre și produse în spațiul de networking, dacă înscriu cel puțin doi participanți în ziua respectivă. Locurile se ocupă în ordinea înscrierii.',
    },
    team: [
      { name: 'Leontin Dinulescu', role: 'Președinte' },
      { name: 'Rareș Stan', role: 'Deputy Event Manager' },
      { name: 'Didina Ferenczy', role: 'Logistic Coordinator' },
      { name: 'Florin Tudorică', role: 'Logistic Coordinator' },
    ],
    keywords: ['conferință agribusiness București', 'forum industria alimentară', 'eveniment retail HoReCa', 'Food Intel Forum 2027'],
  },

  bfs: {
    key: 'bfs',
    moments: ['gallery/12.webp', 'gallery/04.webp', 'gallery/08.webp'],
    name: 'Bucharest Food Summit',
    short: 'BFS',
    path: '/bucharestfoodsummit',
    prod: 'https://bucharestfoodsummit.ro',
    email: 'contact@bucharestfoodsummit.ro',
    phone: PHONE,
    city: 'București',
    accent: '#c98a0c',
    accentName: 'auriu',
    heroImg: 'gallery/03.webp',
    heroPos: 'center 25%',
    aboutImg: 'gallery/04.webp',
    tagline: 'Summitul „de la furcă la furculiță” al României și al Europei de Sud-Est.',
    lead: 'CEO, acționari, retaileri, bancheri, rectori și miniștri: oamenii care decid în lanțul agroalimentar se întâlnesc trei zile la București, în capitala deciziei și a investițiilor.',
    about: [
      'Bucharest Food Summit reunește anual conducerea companiilor din agricultură, producție alimentară, băuturi, retail și HoReCa, alături de energie, banking, tehnologie și inovare.',
      'Este un dialog public–privat–academic cu un scop practic: contacte de business care se transformă în parteneriate, contracte și investiții.',
      'În 2026, conferințele s-au ținut la Academia de Științe Agricole și Silvice „Gheorghe Ionescu-Șișești”, cu expoziție și testare de produse în fiecare pauză.',
    ],
    themes: ['Finanțare în agribusiness', 'Valoare adăugată în lanțul alimentar', 'Cercetare și inovare', 'Tehnologie și transformare digitală', 'Retail și noi modele de consum', 'Export și piețe externe', 'Politici publice', 'Leadership corporativ', 'Sustenabilitate și economie circulară', 'Evoluția sectorului HoReCa'],
    last: {
      edition: 'IX', editionNum: 9, year: 2026,
      dates: '23–25 septembrie 2026', start: '2026-09-23', end: '2026-09-25',
      venue: 'Academia de Științe Agricole și Silvice „Gheorghe Ionescu-Șișești”',
      venueShort: 'ASAS București',
      address: { street: 'Bulevardul Mărăști 61', locality: 'București', country: 'RO' },
      status: 'Încheiată',
    },
    next: {
      edition: 'X', editionNum: 10, year: 2027,
      when: 'septembrie 2027', start: null, end: null, // todo
      note: 'Ediție aniversară: al zecelea an consecutiv.',
    },
    pricing: {
      year: 2026,
      deadline: '',
      packages: [
        { id: 'full', name: 'Acces complet', desc: 'Toate evenimentele din cele 3 zile', price: 1795 },
        { id: 'opening', name: 'ClubLeaderSpace', desc: 'Seara exclusivă ClubLeaderSpace x BucharestFoodSummit', price: 880 },
        { id: 'day', name: 'O zi de conferințe', desc: 'Una dintre cele două zile de conferințe', price: 590 },
      ],
      early: [{ label: 'Înscriere timpurie', pct: 15 }],
      corporate: [{ min: 3, pct: 5 }, { min: 5, pct: 10 }, { min: 7, pct: 15 }],
      benefits: BENEFITS,
      expo: 'Locurile de expunere a produselor în spațiul de networking sunt limitate. Detaliile și pachetele de parteneriat se trimit la cerere.',
    },
    team: [
      { name: 'Leontin Dinulescu', role: 'Președinte' },
      { name: 'Rareș Stan', role: 'Deputy Event Manager' },
    ],
    keywords: ['summit industria alimentară București', 'conferință agroalimentară România', 'eveniment business agricultură', 'Bucharest Food Summit 2027'],
  },

  tifs: {
    key: 'tifs',
    moments: ['gallery/04.webp', 'gallery/05.webp', 'gallery/13.webp'],
    name: 'Timișoara Food Summit',
    short: 'TiFS',
    path: '/timisoarafoodsummit',
    prod: 'https://timisoarafoodsummit.ro',
    email: 'contact@timisoarafoodsummit.ro',
    phone: PHONE,
    city: 'Timișoara',
    accent: '#1f9d8f',
    accentName: 'turcoaz',
    heroImg: 'gallery/12.webp',
    aboutImg: 'gallery/11.webp',
    tagline: 'Summitul Banatului pentru agribusiness, industrie alimentară și retail.',
    lead: 'Antreprenori, autorități centrale și locale, universitari și experți dezbat trei zile, la Timișoara, provocările și oportunitățile de business din vestul României.',
    about: [
      'Timișoara Food Summit duce formatul în vestul țării: conferințe găzduite de universitățile orașului, o seară Club Leader Space pe bază de invitație și analiză de produse premium în fiecare pauză.',
      'Temele pleacă din realitatea regiunii: zootehnie și rase tradiționale, cooperative și asociere, branduri locale, fonduri europene și internaționalizarea businessului din Banat.',
      'Ediția 2026 s-a ținut la USVT „Regele Mihai I”, la Institutul de Cercetări Avansate de Mediu al Universității de Vest și la Universitatea Politehnica, și s-a încheiat sold out.',
    ],
    themes: ['Zootehnie și rase tradiționale', 'Cooperative și asociere', 'Branduri locale și produse tradiționale', 'Fonduri europene și finanțare', 'Robotică și inteligență artificială', 'Internaționalizarea businessului din Banat'],
    last: {
      edition: 'V', editionNum: 5, year: 2026,
      dates: '4–6 noiembrie 2026', start: '2026-11-04', end: '2026-11-06',
      venue: 'Universitatea de Științele Vieții „Regele Mihai I” din Timișoara',
      venueShort: 'USVT, UVT și UPT',
      address: { street: 'Calea Aradului 119', locality: 'Timișoara', country: 'RO' },
      status: 'Sold out',
    },
    next: {
      edition: 'VI', editionNum: 6, year: 2027,
      when: 'noiembrie 2027', start: null, end: null, // todo
      note: '',
    },
    pricing: {
      year: 2026,
      deadline: '',
      packages: [
        { id: 'full', name: 'Acces complet', desc: 'Toate evenimentele din cele 3 zile', price: 1495, extras: ['Goodie bag de la parteneri și sponsori'] },
        { id: 'opening', name: 'Seara de deschidere', desc: 'Festivitatea de deschidere, alături de sponsori și VIP', price: 995 },
        { id: 'day', name: 'O zi de conferințe', desc: 'Una dintre cele două zile de conferințe', price: 495 },
      ],
      early: [{ label: 'Înscriere timpurie, primul val', pct: 15 }, { label: 'Al doilea val', pct: 10 }, { label: 'Al treilea val', pct: 5 }],
      corporate: [{ min: 3, pct: 5 }, { min: 5, pct: 10 }],
      benefits: BENEFITS,
      expo: 'Participanții își pot expune gratuit mostre și produse în spațiul de networking, dacă înscriu cel puțin doi participanți în ziua respectivă. Numărul locurilor este limitat.',
    },
    team: [
      { name: 'Leontin Dinulescu', role: 'Președinte' },
      { name: 'Rareș Stan', role: 'Deputy Event Manager' },
      { name: 'Florin Tudorică', role: 'Logistics Coordinator' },
    ],
    keywords: ['conferință agribusiness Timișoara', 'eveniment industria alimentară Banat', 'summit retail vestul României', 'Timișoara Food Summit 2027'],
  },
};

// Nivelurile de sponsorizare există pe site-urile actuale (doar ca titluri, fără conținut și fără preț).
// Descrierile de mai jos sunt o PROPUNERE de structură, de validat cu echipa de vânzări.
export const SPONSOR_TIERS = [
  { name: 'Platinum / Gold', pitch: 'Partenerul principal al ediției', points: ['Cea mai mare vizibilitate pe scenă, pe site și în comunicare', 'Loc în seara ClubLeaderSpace', 'Speaker în conferința principală'] },
  { name: 'Sponsor Panel', pitch: 'Numele tău pe o conferință', points: ['Asociere cu tema unui panel', 'Speaker sau generator de dezbatere', 'Menționare în program și în materialele FoodBiz'] },
  { name: 'Sustenabilitate', pitch: 'Pentru companiile cu o poveste ESG', points: ['Asociere cu sesiunile de sustenabilitate', 'Prezență în comunicarea dedicată', 'Interviu în FoodBiz'] },
  { name: 'Brand & Product Exposure', pitch: 'Produsul tău, în fața cumpărătorilor', points: ['Spațiu de expunere în zona de networking', 'Logo pe site și în sală', 'Acces pentru echipa de vânzări'] },
  { name: 'Degustare / Expozant', pitch: 'Testare de calitate în fiecare pauză', points: ['Stand de degustare la coffee break', 'Menționare în program', 'Contact direct cu retaileri și HoReCa'] },
];
