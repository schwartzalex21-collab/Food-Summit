#!/usr/bin/env node
// Server local pentru prezentare:  node serve.mjs   →  http://localhost:3000
// Servește ./public și, dacă există ANTHROPIC_API_KEY în mediu, și /api/chat (asistentul cu model real).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const PORT = Number(process.env.PORT) || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4' };

let chat = null;
try { chat = (await import('./api/chat.js')).default; } catch { /* funcția de chat nu există încă */ }

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/chat') {
    if (!chat) { res.writeHead(503).end(); return; }
    let body = '';
    for await (const chunk of req) body += chunk;
    try { req.body = JSON.parse(body || '{}'); } catch { req.body = {}; }
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (obj) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(obj)); };
    return chat(req, res);
  }
  let rel = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  let file = join(ROOT, rel);
  try {
    if ((await stat(file)).isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(308, { Location: url.pathname + '/' + url.search }).end(); return; }
      file = join(file, 'index.html');
    }
    const data = await readFile(file);
    // Safari cere intervale (Range) pentru video.
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (range && extname(file) === '.mp4') {
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
      res.writeHead(206, { 'Content-Type': 'video/mp4', 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 }).end(data.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end('<h1>404</h1><p><a href="/">Înapoi la început</a></p>');
  }
}).listen(PORT, () => console.log(`Deschide http://localhost:${PORT}  (asistent: ${chat && process.env.ANTHROPIC_API_KEY ? 'Claude' : 'mod local'})`));
