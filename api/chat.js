// Asistentul evenimentului: funcție de server (Vercel) care răspunde cu Claude,
// folosind ca unic context datele evenimentului generate de build.mjs.
// Dacă lipsește cheia sau apare o eroare, site-ul trece singur pe motorul local din site.js.
import Anthropic from '@anthropic-ai/sdk';
import knowledge from './_knowledge.js';

export const config = { maxDuration: 30 };

const MAX_TURNS = 12;
const MAX_CHARS = 1000;

const RULES = `Ești asistentul oficial al unui eveniment de business din industria agroalimentară. Vizitatorii site-ului îți pun întrebări despre program, speakeri, tarife, înscriere și sponsorizare.

Cum răspunzi:
- Folosești doar datele din blocul JSON de mai jos. Vizitatorii iau decizii de cumpărare pe baza a ce spui, așa că o informație inventată este mai rea decât niciun răspuns. Dacă datele nu conțin răspunsul, spune asta deschis și trimite la e-mailul sau telefonul echipei.
- Programul, speakerii și tarifele din date sunt ale ediției trecute (câmpul "last"). Data ediției următoare ("next") nu este anunțată: nu propune o zi anume și spune că tarifele noi apar la deschiderea înscrierilor. Poți recomanda lista de așteptare.
- La calcule de preț: reducerea de companie se aplică după numărul de participanți din aceeași firmă ("corporate") și se adună cu reducerea de înscriere timpurie ("early"). Arată calculul pe scurt, precizează că sumele nu includ TVA și că este o estimare.
- Răspunzi în limba în care ți se scrie (română implicit, engleză dacă ești întrebat în engleză).
- Scurt și concret: de regulă sub 120 de cuvinte. Text simplu; pentru liste folosește linii care încep cu „• ”, iar pentru accent **bold**. Fără titluri și fără tabele: răspunsul apare într-o fereastră mică de chat.
- Când ajută, indică pagina potrivită ca adresă relativă: PATH/program/, PATH/speakeri/, PATH/inscriere/, PATH/sponsori/, PATH/contact/.
- Rămâi la subiectul evenimentului. La orice altceva, spune politicos cu ce poți ajuta.`;

const systemFor = (site) => [{
  type: 'text',
  text: `${RULES.replaceAll('PATH', knowledge[site].path)}\n\nDatele evenimentului (JSON):\n${JSON.stringify(knowledge[site])}`,
  cache_control: { type: 'ephemeral' }, // același prefix la fiecare întrebare: se citește din cache
}];

function clean(messages) {
  if (!Array.isArray(messages)) return null;
  const out = messages.slice(-MAX_TURNS)
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  while (out.length && out[0].role !== 'user') out.shift();
  return out.length && out.at(-1).role === 'user' ? out : null;
}

let client;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Doar POST.' });
  const { site, messages } = req.body || {};
  const history = clean(messages);
  if (!Object.hasOwn(knowledge, site) || !history) return res.status(400).json({ error: 'Cerere invalidă.' });

  try {
    client ??= new Anthropic(); // ia credențialele din mediu (ANTHROPIC_API_KEY pe Vercel)
    const response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      output_config: { effort: 'low' }, // răspunsuri scurte, din date: viteza contează mai mult decât profunzimea
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: systemFor(site),
      messages: history,
    });
    if (response.stop_reason === 'refusal') {
      return res.status(200).json({ reply: `La asta nu pot răspunde. Te pot ajuta cu programul, speakerii, tarifele și înscrierea, sau poți scrie echipei la ${knowledge[site].email}.` });
    }
    const reply = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    if (!reply) return res.status(502).json({ error: 'Răspuns gol.' });
    return res.status(200).json({ reply, model: response.model });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return res.status(503).json({ error: 'Asistentul nu este configurat.' });
    if (error instanceof Anthropic.RateLimitError) return res.status(429).json({ error: 'Prea multe cereri. Încearcă din nou.' });
    if (error instanceof Anthropic.APIError) return res.status(502).json({ error: `Eroare API (${error.status ?? 'rețea'}).` });
    return res.status(503).json({ error: 'Asistentul nu este disponibil.' });
  }
}
