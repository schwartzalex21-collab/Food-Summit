#!/usr/bin/env node
// Generează întregul site în ./public din date (data/) și șabloane (src/).
// Fără dependențe:  node build.mjs
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EVENTS } from './data/events.mjs';
import { loadEvent, renderEvent, knowledge } from './src/event.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'public');
const today = new Date().toISOString().slice(0, 10);
const readJson = async (p) => JSON.parse(await readFile(join(ROOT, p), 'utf8'));

async function write(rel, content) {
  const file = join(OUT, rel);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}

await rm(OUT, { recursive: true, force: true });
await cp(join(ROOT, 'static'), OUT, { recursive: true });

let pages = 0;
const events = {};
const news = (await readJson('data/raw/foodbiz.json')).posts;
for (const key of Object.keys(EVENTS)) {
  const e = loadEvent(key, await readJson(`data/raw/${key}.json`));
  events[key] = e;
  for (const [rel, content] of Object.entries(renderEvent(e, today, news))) {
    await write(join(e.path.slice(1), rel), content);
    if (rel.endsWith('.html')) pages++;
  }
}

// Paginile care nu țin de un eveniment anume (se adaugă pe măsură ce există modulele).
for (const mod of ['foodbiz', 'hub', 'plan', 'social', 'studio']) {
  let m;
  try { m = await import(`./src/${mod}.mjs`); } catch (err) { if (err.code === 'ERR_MODULE_NOT_FOUND') continue; throw err; }
  const files = await m.render({ events, today, readJson });
  for (const [rel, content] of Object.entries(files)) { await write(rel, content); if (rel.endsWith('.html') && !rel.includes('/_render/')) pages++; }
}

// Baza de cunoștințe a asistentului, pentru funcția de server (api/chat.js).
await writeFile(join(ROOT, 'api', '_knowledge.js'),
  `// Generat de build.mjs. Nu edita manual.\nexport default ${JSON.stringify(Object.fromEntries(Object.entries(events).map(([k, e]) => [k, knowledge(e)])))};\n`).catch(async (err) => {
  if (err.code !== 'ENOENT') throw err;
  await mkdir(join(ROOT, 'api'), { recursive: true });
  await writeFile(join(ROOT, 'api', '_knowledge.js'), `export default ${JSON.stringify(Object.fromEntries(Object.entries(events).map(([k, e]) => [k, knowledge(e)])))};\n`);
});

// Demo-ul nu trebuie indexat: site-urile reale rămân singura sursă pentru Google.
await write('robots.txt', 'User-agent: *\nDisallow: /\n');

console.log(`Gata: ${pages} pagini în public/ (${Object.values(events).map((e) => `${e.short} ${e.counts.speakers} speakeri / ${e.counts.sessions} sesiuni`).join(', ')})`);
