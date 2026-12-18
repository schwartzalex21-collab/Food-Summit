#!/usr/bin/env node
// Materialele prezentării: filmul din hero (din pozele edițiilor) și capturile „înainte / după”.
// Cerințe: Python 3 cu Pillow, ffmpeg, Google Chrome; pentru capturile „după”, serverul local pornit.
//   node scripts/render-pitch.mjs           (tot)
//   node scripts/render-pitch.mjs film      (doar filmul)
//   node scripts/render-pitch.mjs shots     (doar capturile)
//   node scripts/render-pitch.mjs video     (filmul de rezervă al prezentării; nu face parte din „tot”)
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'static', 'pitch');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.BASE || 'http://localhost:3000';
const what = process.argv[2] || 'all';
const tmp = await mkdtemp(join(tmpdir(), 'pitch-'));
await mkdir(OUT, { recursive: true });

// Rescrierea pe loc face iCloud (dacă proiectul ajunge iar într-un folder sincronizat) să creeze copii; ștergem întâi.
const fresh = async (p) => { await rm(p, { force: true }); return p; };
const pil = (code, ...args) => run('python3', ['-I', '-c', code, ...args]);

if (what === 'all' || what === 'film') {
  // Doar poze cu oameni, fără bannere cu text: titlul stă peste ele.
  const photos = ['fif/gallery/12', 'bfs/gallery/03', 'bfs/gallery/11', 'fif/gallery/03', 'bfs/gallery/13', 'fif/gallery/14', 'bfs/gallery/12', 'bfs/gallery/02'];
  const frames = [];
  for (const [i, p] of photos.entries()) {
    const f = join(tmp, `${i}.jpg`);
    await pil(`from PIL import Image,ImageOps;import sys
im=Image.open(sys.argv[1]).convert('RGB');ImageOps.fit(im,(1600,900),centering=(0.5,0.35)).save(sys.argv[2],quality=92)`, join(ROOT, 'static/assets', `${p}.webp`), f);
    frames.push(f);
  }
  const D = 3.4; const X = 0.9; const FPS = 25; const n = D * FPS;
  const inputs = frames.flatMap((f) => ['-loop', '1', '-framerate', String(FPS), '-t', String(D), '-i', f]);
  const zoom = frames.map((_, i) => `[${i}:v]scale=3200:1800,zoompan=z='${i % 2 ? `1.06-0.06*on/${n}` : `1+0.06*on/${n}`}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1600x900:fps=${FPS},format=yuv420p[v${i}]`);
  let last = 'v0'; const fades = [];
  for (let i = 1; i < frames.length; i++) { const o = i === frames.length - 1 ? 'out' : `x${i}`; fades.push(`[${last}][v${i}]xfade=transition=fade:duration=${X}:offset=${((D - X) * i).toFixed(2)}[${o}]`); last = o; }
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', [...zoom, ...fades].join(';'), '-map', '[out]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', await fresh(join(OUT, 'film.mp4'))], { timeout: 600000 });
  await pil(`from PIL import Image;import sys
Image.open(sys.argv[1]).save(sys.argv[2],quality=80)`, frames[0], await fresh(join(OUT, 'film.jpg')));
  console.log('film: static/pitch/film.mp4');
}

if (what === 'all' || what === 'shots') {
  const sites = { bfs: 'bucharestfoodsummit', fif: 'foodintelforum', tifs: 'timisoarafoodsummit' };
  for (const [key, dom] of Object.entries(sites)) {
    for (const [side, url] of [['inainte', `https://${dom}.ro/`], ['dupa', `${BASE}/${dom}/`]]) {
      const png = join(tmp, `${key}-${side}.png`);
      await run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1440,900', '--virtual-time-budget=8000',
        `--user-data-dir=${join(tmp, `p-${side}`)}`, `--screenshot=${png}`, url], { timeout: 90000 });
      await pil(`from PIL import Image;import sys
Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=82)`, png, await fresh(join(OUT, `${key}-${side}.jpg`)));
    }
    console.log(`capturi ${key}`);
  }
}
if (what === 'video') {
  // Filmul de rezervă: fiecare ecran al prezentării, cu tranziții, pentru cazul în care nu merge internetul.
  // ?solo= arată un singur ecran sus în pagină: capturile automate nu păstrează poziția de derulare
  const shots = [['/?solo=start', 6], ['/?solo=inainte-dupa&ba=100', 4], ['/?solo=inainte-dupa&ba=0', 5], ['/bucharestfoodsummit/', 5], ['/?solo=speaker', 6], ['/?solo=oferta', 6],
    ['/?solo=asistent&auto', 6], ['/?solo=social', 5], ['/?solo=plan', 6]];
  const frames = [];
  for (const [i, [path]] of shots.entries()) {
    const png = join(tmp, `v${i}.png`);
    await run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1920,1080', '--virtual-time-budget=7000',
      `--user-data-dir=${join(tmp, `pv${i}`)}`, `--screenshot=${png}`, `${BASE}${path}`], { timeout: 90000 });
    frames.push(png);
    process.stdout.write(`\rcadru ${i + 1}/${shots.length}`);
  }
  console.log('');
  const X = 0.8; const FPS = 25;
  const inputs = frames.flatMap((f, i) => ['-loop', '1', '-framerate', String(FPS), '-t', String(shots[i][1]), '-i', f]);
  const zoom = frames.map((_, i) => `[${i}:v]scale=3840:2160,zoompan=z='1+0.025*on/${shots[i][1] * FPS}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=${FPS},format=yuv420p[v${i}]`);
  let last = 'v0'; let t = shots[0][1]; const fades = [];
  for (let i = 1; i < frames.length; i++) { const o = i === frames.length - 1 ? 'out' : `x${i}`; fades.push(`[${last}][v${i}]xfade=transition=fade:duration=${X}:offset=${(t - X * i).toFixed(2)}[${o}]`); t += shots[i][1]; last = o; }
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', [...zoom, ...fades].join(';'), '-map', '[out]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', await fresh(join(OUT, 'demo-rezerva.mp4'))], { timeout: 900000 });
  console.log('film de rezervă: static/pitch/demo-rezerva.mp4');
}
await rm(tmp, { recursive: true, force: true });
