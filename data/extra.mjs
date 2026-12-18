// Date pentru pachetul 1: promisiunea din hero, fotografiile care se succed,
// profilurile de vizitator („Sunt…”) și textele în engleză.

/** Promisiunea într-o linie. Prima din `alt` e cea afișată; schimbi ordinea ca să alegi alta.
 *  Cuvintele dintre asteriscuri apar în italic. */
export const PROMISE = {
  fif: {
    alt: ['Unde fermierii, procesatorii și retailerii *bat palma*.', 'Trei zile în care lanțul alimentar stă la aceeași masă.', 'Primăvara în care industria alimentară își face planurile.'],
    en: 'Where farmers, processors and retailers *shake hands*.',
    slides: ['gallery/12.webp', 'gallery/03.webp', 'gallery/11.webp', 'gallery/14.webp'],
  },
  bfs: {
    alt: ['Aici se *decide* ce ajunge de la furcă la furculiță.', 'Locul unde industria alimentară își ia deciziile.', 'Trei zile cu oamenii care conduc lanțul alimentar.'],
    en: 'Where the road from farm to fork gets *decided*.',
    slides: ['gallery/03.webp', 'gallery/11.webp', 'gallery/12.webp', 'gallery/13.webp'],
  },
  tifs: {
    alt: ['Vestul României își face afacerile la *aceeași masă*.', 'Unde Banatul întâlnește industria alimentară.', 'Agribusinessul din vest, trei zile în același loc.'],
    en: 'Western Romania does business at *one table*.',
    slides: ['gallery/12.webp', 'gallery/04.webp', 'gallery/11.webp', 'gallery/01.webp'],
  },
};

/** Profiluri de vizitator. `keys` se caută (fără diacritice) în titlurile sesiunilor și în funcțiile speakerilor. */
export const PERSONAS = [
  { id: 'fermier', ro: 'Fermier', en: 'Farmer', keys: ['fermier', 'ferma', 'agricult', 'zootehn', 'cooperativ', 'subven', 'rase', 'pomicol', 'apicol', 'pisci', 'cereal', 'lapar'],
    gain: 'Stai la masă cu procesatorii, retailerii și băncile care îți pot cumpăra sau finanța producția.', gainEn: 'Sit down with the processors, retailers and banks that can buy or finance your production.' },
  { id: 'procesator', ro: 'Procesator', en: 'Processor', keys: ['proces', 'product', 'lactate', 'carne', 'brand', 'marj', 'valoare adaug', 'antreprenor'],
    gain: 'Îți pui produsele în fața cumpărătorilor și afli din prima mână ce cer retailul și HoReCa.', gainEn: 'Put your products in front of buyers and hear first-hand what retail and HoReCa are asking for.' },
  { id: 'retailer', ro: 'Retailer', en: 'Retailer', keys: ['retail', 'auchan', 'profi', 'consum', 'raft', 'marketplace', 'supply', 'desfacere', 'lant'],
    gain: 'Găsești producători locali gata de listare și îi testezi la degustare, în pauze.', gainEn: 'Find local producers ready for listing and test them at the tasting breaks.' },
  { id: 'horeca', ro: 'HoReCa', en: 'HoReCa', keys: ['horeca', 'ospital', 'restaurant', 'gastronom', 'hotel', 'turism', 'fpior', 'hora'],
    gain: 'Cunoști furnizori cu produse românești premium și discuți direct cantități și prețuri.', gainEn: 'Meet suppliers with premium Romanian products and talk volumes and prices directly.' },
  { id: 'finantator', ro: 'Finanțator', en: 'Investor or bank', keys: ['finant', 'financ', 'banc', 'credit', 'fond', 'investi', 'bursa', 'fiscal', 'tax', 'exim'],
    gain: 'Întâlnești antreprenori cu proiecte de investiții și autoritățile care gestionează fondurile.', gainEn: 'Meet entrepreneurs with investment projects and the authorities that manage the funds.' },
  { id: 'institutie', ro: 'Autoritate sau universitate', en: 'Public body or university', keys: ['minister', 'secretar de stat', 'afir', 'ansvsa', 'madr', 'consili', 'primar', 'rector', 'univers', 'academi', 'institut', 'cercet', 'parlament', 'comisi', 'anpc', 'statiunea'],
    gain: 'Auzi direct de la antreprenori ce îi blochează și ce ar schimba mâine.', gainEn: 'Hear directly from entrepreneurs what holds them back and what they would change tomorrow.' },
];

const BENEFITS_EN = [
  'Access to the conferences and sessions on your day(s) of attendance',
  'Presentation materials',
  'Badge and identification materials',
  'Coffee breaks, exhibition and product tasting',
  'Networking with entrepreneurs, central and local authorities, academia and European institutions',
  'Direct meetings with the speakers',
];
const PKG_EN = {
  full: { name: 'Full access', desc: 'All events across the 3 days' },
  opening: { name: 'Opening evening', desc: 'The opening ceremony, with sponsors and VIP guests' },
  day: { name: 'One conference day', desc: 'One of the two conference days' },
};

/** Texte în engleză pentru homepage și pagina de înscriere. Programul rămâne în română. */
export const EN = {
  fif: {
    tagline: 'The spring business event for agribusiness, food and beverage production, retail and HoReCa.',
    when: 'May 2027', dates: '6–8 May 2026', city: 'Bucharest', status: 'Sold out',
    venue: 'the University of Agronomic Sciences and Veterinary Medicine of Bucharest',
    packages: PKG_EN, benefits: BENEFITS_EN, early: ['Early registration, first wave', 'Early registration, second wave'],
    deadline: 'Registration deadline in 2026: 20 April.',
    expo: 'Participants can exhibit samples and products in the networking area free of charge when they register at least two participants for that day. Places are allocated in order of registration.',
  },
  bfs: {
    tagline: 'The “farm to fork” summit of Romania and South-East Europe.',
    when: 'September 2027', dates: '23–25 September 2026', city: 'Bucharest', status: 'Completed',
    venue: 'the “Gheorghe Ionescu-Șișești” Academy of Agricultural and Forestry Sciences',
    packages: { ...PKG_EN, opening: { name: 'ClubLeaderSpace', desc: 'The exclusive ClubLeaderSpace x BucharestFoodSummit evening' } }, benefits: BENEFITS_EN, early: ['Early registration'],
    deadline: '',
    expo: 'Product exhibition places in the networking area are limited. Details and partnership packages are sent on request.',
  },
  tifs: {
    tagline: 'The Banat summit for agribusiness, the food industry and retail.',
    when: 'November 2027', dates: '4–6 November 2026', city: 'Timișoara', status: 'Sold out',
    venue: 'the “King Michael I” University of Life Sciences in Timișoara',
    packages: PKG_EN, benefits: BENEFITS_EN, early: ['Early registration, first wave', 'Second wave', 'Third wave'],
    deadline: '',
    expo: 'Participants can exhibit samples and products in the networking area free of charge when they register at least two participants for that day. The number of places is limited.',
  },
};
