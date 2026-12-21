// Fabrique une pub CampConnect : textes tirés au sort, voix off Piper, musique générée,
// image de fond Pollinations (repli : photos Unsplash), rendu Remotion en MP4 1080x1920.
// Usage : node outils/studio-remotion/render.mjs [vac|ger] [classique|avant] [dossier_sortie]
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile, rm, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FEAT, HOOK, AVANT, CTA, TAGS, THEMES, PAYSAGES, dire } from './textes.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PUB = join(ROOT, 'public'), GEN = join(PUB, 'gen');
const cible = process.argv[2] === 'ger' ? 'ger' : 'vac';
const modele = process.argv[3] === 'avant' ? 'avant' : 'classique';
const out = resolve(process.argv[4] || 'videos-du-jour');
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const id = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
const CHROME = ['/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'].find(existsSync);

// Police Poppins installée pour Chromium (aucun réseau pendant le rendu).
const FONTS = join(process.env.HOME || '/root', '.local/share/fonts');
await mkdir(FONTS, { recursive: true });
for (const f of ['Poppins-SemiBold.ttf', 'Poppins-ExtraBold.ttf']) await copyFile(join(ROOT, 'polices', f), join(FONTS, f));
try { execFileSync('fc-cache', ['-f', FONTS]); } catch { /* fc-cache absent : Chromium relit le dossier */ }
await rm(GEN, { recursive: true, force: true });
await mkdir(GEN, { recursive: true });
await mkdir(out, { recursive: true });

// 1. Le scénario
const photos = shuffle([1, 2, 3, 4, 5, 6, 7, 8].map(i => `img/p${i}.jpg`));
let scenes;
if (modele === 'avant') {
  const [avant, ecran, apres] = pick(AVANT[cible]);
  scenes = [{ type: 'hook', text: avant, photo: photos[0] }, { type: 'feat', text: apres, screen: `img/${ecran}.jpg`, photo: photos[1] }];
  const autre = shuffle(FEAT[cible].filter(f => f[0] !== ecran))[0];
  scenes.push({ type: 'feat', text: autre[1], screen: `img/${autre[0]}.jpg`, photo: photos[2] });
} else {
  scenes = [{ type: 'hook', text: pick(HOOK[cible]), photo: photos[0] }, ...shuffle(FEAT[cible]).slice(0, 3).map((f, i) => ({ type: 'feat', text: f[1], screen: `img/${f[0]}.jpg`, photo: photos[i + 1] }))];
}
scenes.push({ type: 'cta', text: CTA[cible].text, sub: CTA[cible].sub, voix: CTA[cible].voix });

// 2. Image de fond de l'accroche (Pollinations, gratuit mais limité) ; en cas d'échec on garde la photo.
if (process.env.POLLINATIONS !== '0') try {
  const r = await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(pick(PAYSAGES))}?width=1080&height=1920&nologo=true&seed=${Math.floor(Math.random() * 1e6)}`, { signal: AbortSignal.timeout(60000) });
  const buf = Buffer.from(await r.arrayBuffer());
  if (r.ok && (r.headers.get('content-type') || '').startsWith('image/') && buf.length > 50000) { await writeFile(join(GEN, 'fond.jpg'), buf); scenes[0].photo = 'gen/fond.jpg'; }
} catch { /* repli sur la photo */ }

// 3. Voix off, une par scène ; la scène dure au moins le temps de sa phrase.
const voix = join(ROOT, 'voix', 'fr_FR-siwis-medium.onnx');
if (!existsSync(voix)) { // voix Piper française (libre), téléchargée une fois
  await mkdir(dirname(voix), { recursive: true });
  for (const ext of ['', '.json']) {
    const r = await fetch(`https://huggingface.co/rhasspy/piper-voices/resolve/main/fr/fr_FR/siwis/medium/fr_FR-siwis-medium.onnx${ext}`);
    if (!r.ok) throw new Error('voix introuvable : ' + r.status);
    await writeFile(voix + ext, Buffer.from(await r.arrayBuffer()));
  }
}
scenes.forEach((sc, i) => {
  const wav = join(GEN, `voix${i}.wav`);
  execFileSync('python3', ['-m', 'piper', '-m', voix, '-f', wav, '--length-scale', '0.92'], { input: dire(sc.voix || sc.text), stdio: ['pipe', 'ignore', 'ignore'] });
  const sec = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]).toString());
  sc.voice = `gen/voix${i}.wav`;
  sc.dur = Math.max(sc.type === 'cta' ? 120 : sc.type === 'hook' ? 84 : 105, Math.ceil((sec + 0.9) * 30));
});

// 4. Musique douce générée (libre de droits par construction).
const total = scenes.reduce((s, sc) => s + sc.dur, 0) / 30 + 1;
execFileSync('python3', [join(ROOT, 'musique.py'), join(GEN, 'musique.wav'), String(total)]);

// 5. Rendu
const props = { theme: pick(THEMES), scenes, music: 'gen/musique.wav' };
const serveUrl = await bundle({ entryPoint: join(ROOT, 'src', 'index.jsx'), publicDir: PUB });
const composition = await selectComposition({ serveUrl, id: 'Pub', inputProps: props, browserExecutable: CHROME });
const nom = `campconnect-${cible === 'ger' ? 'gerants' : 'vacanciers'}-${modele}-${id}`;
const mp4 = join(out, nom + '.mp4'), brut = join(GEN, 'brut.mp4');
await renderMedia({ composition, serveUrl, codec: 'h264', outputLocation: brut, inputProps: props, browserExecutable: CHROME, crf: 20, audioBitrate: '160k', concurrency: 4 });
// Moins de 7 Mo : limite d'envoi du connecteur Google Drive.
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', brut, '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', '3000k', '-bufsize', '6000k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', mp4]);

const feats = scenes.filter(s => s.type === 'feat').map(s => '✅ ' + s.text).join('\n');
const legende = `${scenes[0].text}\n\n${feats}\n\n${CTA[cible].text} 👉 campconnect.fr\n\n${TAGS[cible]}\n`;
await writeFile(join(out, nom + '.txt'), legende);
console.log(JSON.stringify({ mp4, legende: join(out, nom + '.txt'), fond: scenes[0].photo }));
