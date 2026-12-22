// Histoires muettes : page HTML avec seek(t), capturée image par image avec Playwright, assemblée avec ffmpeg (H.264, sans audio).
// node histoires/rendre.mjs <id> planche.jpg 0,1.2,…   -> images clés      |  node histoires/rendre.mjs <id> <dossier> -> A, B et miniature
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ici = dirname(fileURLToPath(import.meta.url)), [id, sortie, liste] = process.argv.slice(2), js = `page-${id}.js`, html = join(ici, `page-${id}.html`);
await build({ entryPoints: [join(ici, 'page.jsx')], bundle: true, outfile: join(ici, js), jsx: 'transform', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error' });
writeFileSync(html, `<!doctype html><meta charset=utf8><style>*{margin:0}body{width:1080px;height:1920px;overflow:hidden}svg{display:block}</style><div id=r></div><script src="${js}"></script>`);
const nav = await chromium.launch({ args: ['--allow-file-access-from-files'] }), page = await nav.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', e => { console.error(String(e)); process.exitCode = 1; });
await page.goto('file://' + html); await page.evaluate(() => window.pret);
const tmp = mkdtempSync(join(tmpdir(), 'hist-')), duree = await page.evaluate(i => window.duree(i), id);
const photo = async (t, v, f) => { await page.evaluate(([i, t, v]) => window.seek(i, t, v), [id, t, v]); await page.screenshot({ path: f, type: 'jpeg', quality: 95 }); };
const n = i => String(i).padStart(4, '0') + '.jpg';
if (liste) {
  const L = liste.split(','); let i = 0;
  for (const x of L) await photo(parseFloat(x), x.endsWith('b') ? 1 : 0, join(tmp, n(i++)));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', join(tmp, '%04d.jpg'), '-vf', `scale=300:-1,tile=${Math.min(8, L.length)}x${Math.ceil(L.length / 8)}`, '-frames:v', '1', '-update', '1', resolve(sortie)]);
} else {
  const N = Math.round(duree * 30), D = resolve(sortie); mkdirSync(D, { recursive: true });
  const enc = nom => execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', '30', '-i', join(tmp, '%04d.jpg'), '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '4500k', '-bufsize', '9000k', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', join(D, nom)]);
  for (let i = 0; i < N; i++) await photo(i / 30, 0, join(tmp, n(i)));
  await page.evaluate(([i]) => window.seek(i, 0, 0), [id]); await page.screenshot({ path: join(D, id + '-miniature.png') });
  enc(id + '-A.mp4');
  for (let i = 0; i < 60; i++) await photo(i / 30, 1, join(tmp, n(i)));
  enc(id + '-B.mp4');
}
await nav.close();
