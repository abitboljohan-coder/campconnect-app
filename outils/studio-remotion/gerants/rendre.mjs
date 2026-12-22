// Rend une vidéo « gérants ».  node gerants/rendre.mjs Horoscope [dossier]          -> MP4 1080x1920, 30 i/s
//                              node gerants/rendre.mjs Horoscope planche.jpg 0,50,153 -> planche d'images clés
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), [id, sortie = 'videos-du-jour', liste] = process.argv.slice(2);
const polices = join(process.env.HOME || '/root', '.local/share/fonts'); mkdirSync(polices, { recursive: true });
for (const f of readdirSync(join(R, 'polices')).filter(f => f.endsWith('.ttf'))) copyFileSync(join(R, 'polices', f), join(polices, f));
try { execFileSync('fc-cache', ['-f', polices]); } catch { /* Chromium relit le dossier */ }
const browserExecutable = ['/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'].find(existsSync);
const serveUrl = await bundle({ entryPoint: join(R, 'src/index.jsx'), publicDir: join(R, 'public') });
const composition = await selectComposition({ serveUrl, id, browserExecutable });
if (liste) {
  const tmp = mkdtempSync(join(tmpdir(), 'cles-')), F = liste.split(',').map(Number);
  let n = 0; const file = F.map((frame, i) => ({ frame, output: join(tmp, String(i).padStart(3, '0') + '.jpg') }));
  await Promise.all([0, 1, 2, 3].map(async () => { while (n < file.length) await renderStill({ composition, serveUrl, imageFormat: 'jpeg', browserExecutable, ...file[n++] }); }));
  const col = Math.min(5, F.length);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', join(tmp, '%03d.jpg'), '-vf', `scale=400:-1,tile=${col}x${Math.ceil(F.length / col)}`, '-frames:v', '1', '-update', '1', resolve(sortie)]);
  console.log(resolve(sortie));
} else {
  mkdirSync(resolve(sortie), { recursive: true });
  const mp4 = join(resolve(sortie), `campconnect-gerants-${id.toLowerCase()}.mp4`), brut = join(mkdtempSync(join(tmpdir(), 'rendu-')), 'v.mp4');
  await renderMedia({ composition, serveUrl, codec: 'h264', outputLocation: brut, browserExecutable, crf: 17, concurrency: 4, muted: true });
  // Moins de 7 Mo : limite d'envoi du connecteur Google Drive.
  const son = join(R, 'public/gerants', id.toLowerCase() + '.m4a');
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', brut, '-i', son, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-maxrate', '1900k', '-bufsize', '3800k', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', mp4]);
  console.log(mp4);
}
process.exit(0);
