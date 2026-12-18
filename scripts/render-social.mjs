#!/usr/bin/env node
// Transformă șabloanele din /marketing/_render/ în imagini JPG și reel-uri MP4, în static/marketing/.
// Cerințe: Google Chrome, ffmpeg (brew install ffmpeg), serverul local pornit (node serve.mjs).
//   node build.mjs && node scripts/render-social.mjs          (toate)
//   node scripts/render-social.mjs bfs-03 fif-reel-1           (doar câteva)
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE || 'http://localhost:3000';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = join(ROOT, 'static', 'marketing');
const only = process.argv.slice(2);

const manifest = JSON.parse(await readFile(join(ROOT, 'public', 'marketing', '_render', 'manifest.json'), 'utf8'));
const tmp = await mkdtemp(join(tmpdir(), 'social-'));
for (const d of ['posts', 'thumbs', 'reels']) await mkdir(join(OUT, d), { recursive: true });

async function shot(item) {
  const png = join(tmp, `${item.id}.png`);
  await run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${item.w},${item.h}`,
    '--virtual-time-budget=5000', `--user-data-dir=${join(tmp, 'profile')}`, `--screenshot=${png}`, `${BASE}/marketing/_render/${item.id}/`], { timeout: 60000 });
  return png;
}

// Șterge întâi fișierul vechi: rescrierea pe loc face iCloud să creeze copii „ 2”.
const jpg = async (src, dst, extra = []) => { await rm(dst, { force: true }); return run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '84', ...extra, src, '--out', dst]); };

const todo = manifest.filter((m) => !only.length || only.some((o) => m.id.startsWith(o)));
const reelPngs = {};
let n = 0;
for (const item of todo) {
  const png = await shot(item);
  if (item.reel) {
    (reelPngs[item.reel] ||= []).push(png);
  } else {
    await jpg(png, join(OUT, 'posts', `${item.id}.jpg`));
    await jpg(png, join(OUT, 'thumbs', `${item.id}.jpg`), ['-Z', '540']);
  }
  process.stdout.write(`\r${++n}/${todo.length} ${item.id}        `);
}
console.log('');

// Reel: fiecare cadru 3 s cu zoom lent, tranziții de 0,5 s între cadre → 13 s, 1080×1920, fără sunet.
for (const [key, pngs] of Object.entries(reelPngs)) {
  if (pngs.length < 2) continue;
  const D = 3; const X = 0.5; const FPS = 30;
  const inputs = pngs.flatMap((p) => ['-loop', '1', '-framerate', String(FPS), '-t', String(D), '-i', p]);
  const zoom = pngs.map((_, i) => `[${i}:v]scale=2160:3840,zoompan=z='1+0.045*on/${D * FPS}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=${FPS},format=yuv420p[v${i}]`);
  let last = 'v0'; const fades = [];
  for (let i = 1; i < pngs.length; i++) { const outL = i === pngs.length - 1 ? 'out' : `x${i}`; fades.push(`[${last}][v${i}]xfade=transition=fade:duration=${X}:offset=${(D - X) * i}[${outL}]`); last = outL; }
  const mp4 = join(OUT, 'reels', `${key}.mp4`);
  await rm(mp4, { force: true });
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', [...zoom, ...fades].join(';'), '-map', '[out]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4], { timeout: 300000 });
  await jpg(pngs[0], join(OUT, 'reels', `${key}.jpg`), ['-Z', '960']);
  console.log(`reel ${key}: ${mp4}`);
}
await rm(tmp, { recursive: true, force: true });
console.log('Gata. Rulează din nou node build.mjs ca imaginile să ajungă în public/.');
