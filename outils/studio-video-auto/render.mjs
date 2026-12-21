// Rend une vidéo CampConnect sans personne : ouvre le studio dans Chromium,
// clique « Créer une vidéo », récupère la vidéo, la convertit en MP4 (iPhone, TikTok, Instagram).
// Usage : node outils/studio-video-auto/render.mjs [vac|ger|mix] [dossier_sortie]
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = dirname(fileURLToPath(import.meta.url));
const cible = ['vac', 'ger', 'mix'].includes(process.argv[2]) ? process.argv[2] : 'mix';
const out = resolve(process.argv[3] || 'videos-du-jour');
const TYPES = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png' };

const server = createServer(async (req, res) => {
  const path = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!path.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try { const f = path.endsWith('/') ? join(path, 'index.html') : path; res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }).end(await readFile(f)); }
  catch { res.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise(ok => server.once('listening', ok));
const url = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.click(`#cible button[data-v="${cible}"]`);
  await page.click('#go');
  try { await page.waitForFunction(() => (window.made || []).length > 0, null, { timeout: 90000 }); } catch (e) { console.error('Etat du studio :', await page.evaluate(() => document.body.innerText.slice(0, 600))); throw e; }
  const item = await page.evaluate(async () => {
    const it = window.made[0], buf = new Uint8Array(await it.blob.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { name: it.name, caption: it.caption, type: it.blob.type, b64: btoa(s) };
  });
  await mkdir(out, { recursive: true });
  const base = item.name.replace(/\.(webm|mp4)$/, '');
  const raw = join(out, base + '.src.' + (item.type.includes('mp4') ? 'mp4' : 'webm'));
  await writeFile(raw, Buffer.from(item.b64, 'base64'));
  const mp4 = join(out, base + '.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', mp4]);
  await writeFile(join(out, base + '.txt'), item.caption + '\n');
  console.log(JSON.stringify({ mp4, caption: join(out, base + '.txt') }));
} finally { await browser.close(); server.close(); }
