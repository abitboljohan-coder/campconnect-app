// Fabrique une pub CampConnect : textes tirés au sort, voix off Piper, musique générée,
// image de fond Pollinations (repli : photos Unsplash), rendu Remotion en MP4 1080x1920.
// Usage : node render.mjs [vac|ger] [format|hasard] [dossier_sortie]
//         node render.mjs [vac|ger] scenario.json [dossier_sortie]   (scénario écrit à la main ou par Claude)
// Formats : classique, avant, liste, question, pov, journee, tuto, split. Voix, police, légende,
// transition, couleurs et ambiance musicale changent à chaque vidéo.
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile, rm, copyFile, readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ECRANS, FORMATS, FEAT, HOOK, AVANT, LISTE, QUESTION, POV, JOURNEE, TUTO, CTA, TAGS, THEMES, POLICES, LEGENDES, TRANSITIONS, AMBIANCES, VOIX, PAYSAGES, dire } from './textes.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PUB = join(ROOT, 'public'), GEN = join(PUB, 'gen');
const cible = process.argv[2] === 'ger' ? 'ger' : 'vac';
const arg = process.argv[3] || 'hasard';
const out = resolve(process.argv[4] || 'videos-du-jour');
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const id = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
const CHROME = ['/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'].find(existsSync);

// Police Poppins installée pour Chromium (aucun réseau pendant le rendu).
const FONTS = join(process.env.HOME || '/root', '.local/share/fonts');
await mkdir(FONTS, { recursive: true });
for (const f of (await readdir(join(ROOT, 'polices'))).filter(n => n.endsWith('.ttf'))) await copyFile(join(ROOT, 'polices', f), join(FONTS, f));
try { execFileSync('fc-cache', ['-f', FONTS]); } catch { /* fc-cache absent : Chromium relit le dossier */ }
await rm(GEN, { recursive: true, force: true });
await mkdir(GEN, { recursive: true });
await mkdir(out, { recursive: true });

// 1. Le scénario : fichier JSON écrit chaque matin par Claude, sinon tiré au sort dans les textes.
const photos = shuffle([1, 2, 3, 4, 5, 6, 7, 8].map(i => `img/p${i}.jpg`));
let sc0 = arg.endsWith('.json') ? JSON.parse(await readFile(resolve(arg), 'utf8')) : hasard(cible, FORMATS.includes(process.argv[3]) ? process.argv[3] : pick(FORMATS));
const S = verifier(sc0);
const scenes = S.scenes;
scenes.forEach((s, i) => { s.photo = photos[i % 8]; });
scenes.push({ type: 'cta', ...S.cta });

const maj = t => t[0].toUpperCase() + t.slice(1);
function hasard(c, format) {
  const feats = shuffle(FEAT[c]).filter((f, i, a) => a.findIndex(g => g[0] === f[0]) === i);
  const f3 = feats.slice(0, 3).map(f => ({ type: 'feat', text: f[1], screen: f[0] }));
  let sc;
  if (format === 'avant') { const [av, e, ap] = pick(AVANT[c]); sc = [{ type: 'hook', text: av }, { type: 'feat', text: ap, screen: e }, f3.find(f => f.screen !== e)]; }
  else if (format === 'split') { const [av, e, ap] = pick(AVANT[c]); sc = [{ type: 'hook', text: pick(HOOK[c]), geant: true }, { type: 'split', avant: maj(av.replace(/^Avant : /, '')), apres: maj(ap.replace(/^(Maintenant|Avec CampConnect) : /, '')), screen: e }, f3.find(f => f.screen !== e)]; }
  else if (format === 'liste') sc = [{ type: 'hook', text: pick(LISTE[c]), geant: true }, ...f3.map((f, i) => ({ ...f, badge: String(i + 1) }))];
  else if (format === 'question') { const [q, r, e] = pick(QUESTION[c]); sc = [{ type: 'bulle', q, r, screen: e }, ...f3.filter(f => f.screen !== e).slice(0, 2)]; }
  else if (format === 'pov') { const [t, e, r] = pick(POV[c]); sc = [{ type: 'hook', text: t }, { type: 'feat', text: r, screen: e, zoom: pick(['haut', 'milieu']) }, f3.find(f => f.screen !== e)]; }
  else if (format === 'journee' || format === 'tuto') { const J = (format === 'journee' ? JOURNEE : TUTO)[c]; sc = [{ type: 'hook', text: J.titre, geant: Math.random() < 0.5 }, ...J.etapes.filter((e, i, a) => a.length < 4 || i !== Math.floor(Math.random() * a.length)).slice(0, 3).map(([b, t, e]) => ({ type: 'feat', badge: b, text: t, screen: e }))]; }
  else sc = [{ type: 'hook', text: pick(HOOK[c]), geant: Math.random() < 0.3 }, ...f3.map(f => ({ ...f, zoom: Math.random() < 0.3 ? pick(['haut', 'milieu', 'bas']) : undefined }))];
  return { cible: c, format, scenes: sc };
}

// Contrôle du scénario (il peut venir d'un fichier) : types, écrans et longueurs autorisés seulement.
function verifier(s) {
  const txt = (t, max = 90) => { t = String(t ?? '').replace(/[<>{}]/g, '').trim(); if (!t || t.length > max) throw new Error('texte vide ou trop long : ' + t); return t; };
  const ecran = e => { e = String(e || '').replace(/^img\//, '').replace(/\.jpg$/, ''); if (!ECRANS.includes(e)) throw new Error('écran inconnu : ' + e); return `img/${e}.jpg`; };
  if (!Array.isArray(s.scenes) || s.scenes.length < 2 || s.scenes.length > 6) throw new Error('2 à 6 scènes');
  const scenes = s.scenes.map(x => {
    if (x.type === 'hook') return { type: 'hook', text: txt(x.text), geant: !!x.geant, voix: x.voix && txt(x.voix, 200) };
    if (x.type === 'feat') return { type: 'feat', text: txt(x.text), screen: ecran(x.screen), badge: x.badge ? txt(x.badge, 9) : undefined, zoom: ['haut', 'milieu', 'bas'].includes(x.zoom) ? x.zoom : undefined, voix: x.voix && txt(x.voix, 200) };
    if (x.type === 'bulle') return { type: 'bulle', q: txt(x.q, 70), r: txt(x.r, 70), screen: x.screen ? ecran(x.screen) : undefined, voix: x.voix && txt(x.voix, 200) };
    if (x.type === 'split') return { type: 'split', avant: txt(x.avant, 70), apres: txt(x.apres, 70), screen: ecran(x.screen), voix: x.voix && txt(x.voix, 200) };
    throw new Error('type de scène inconnu : ' + x.type);
  });
  const cta = s.cta ? { text: txt(s.cta.text, 50), sub: s.cta.sub ? txt(s.cta.sub, 60) : '', voix: s.cta.voix ? txt(s.cta.voix, 200) : undefined } : pick(CTA[cible]);
  return { format: txt(s.format || 'libre', 20).replace(/[^a-z0-9-]/gi, ''), scenes, cta, legende: s.legende ? String(s.legende).slice(0, 2000) : '' };
}

// 2. Image de fond de l'accroche (Pollinations, gratuit mais limité) ; en cas d'échec on garde la photo.
if (process.env.POLLINATIONS !== '0') try {
  const r = await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(pick(PAYSAGES))}?width=1080&height=1920&nologo=true&seed=${Math.floor(Math.random() * 1e6)}`, { signal: AbortSignal.timeout(60000) });
  const buf = Buffer.from(await r.arrayBuffer());
  if (r.ok && (r.headers.get('content-type') || '').startsWith('image/') && buf.length > 50000) { await writeFile(join(GEN, 'fond.jpg'), buf); scenes[0].photo = 'gen/fond.jpg'; }
} catch { /* repli sur la photo */ }

// 3. Voix off (une voix Piper tirée au sort), une par scène ; la scène dure au moins le temps de sa phrase.
const [vn, vq, locuteur] = pick(VOIX);
const voix = join(ROOT, 'voix', `fr_FR-${vn}-${vq}.onnx`);
if (!existsSync(voix)) { // voix Piper française (libre), téléchargée une fois
  await mkdir(dirname(voix), { recursive: true });
  for (const ext of ['', '.json']) {
    const r = await fetch(`https://huggingface.co/rhasspy/piper-voices/resolve/main/fr/fr_FR/${vn}/${vq}/fr_FR-${vn}-${vq}.onnx${ext}`);
    if (!r.ok) throw new Error('voix introuvable : ' + r.status);
    await writeFile(voix + ext, Buffer.from(await r.arrayBuffer()));
  }
}
const parle = sc => sc.voix || (sc.type === 'bulle' ? `${sc.q} ${sc.r}.` : sc.type === 'split' ? `Avant, ${sc.avant}. Maintenant, ${sc.apres}.` : sc.badge && !/^\d+$/.test(sc.badge) ? `${sc.badge}. ${sc.text}` : sc.text);
const vitesse = String(0.8 + Math.random() * 0.1);
scenes.forEach((sc, i) => {
  const wav = join(GEN, `voix${i}.wav`);
  execFileSync('python3', ['-m', 'piper', '-m', voix, '-s', String(locuteur), '-f', wav, '--length-scale', vitesse], { input: dire(parle(sc)), stdio: ['pipe', 'ignore', 'ignore'] });
  const sec = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]).toString());
  sc.voice = `gen/voix${i}.wav`;
  const min = { cta: 120, hook: 84, bulle: 150, split: 150 }[sc.type] ?? 105;
  sc.dur = Math.max(min, Math.ceil((sec + 0.9) * 30) + (sc.type === 'bulle' ? 30 : 0));
});

// 4. Musique douce générée (libre de droits par construction).
const total = scenes.reduce((s, sc) => s + sc.dur, 0) / 30 + 1;
const ambiance = pick(AMBIANCES);
execFileSync('python3', [join(ROOT, 'musique.py'), join(GEN, 'musique.wav'), String(total), ambiance]);

// 5. Rendu
const style = { police: pick(POLICES), legende: pick(LEGENDES), transition: pick(TRANSITIONS) };
const props = { theme: pick(THEMES), scenes, music: 'gen/musique.wav', style };
const serveUrl = await bundle({ entryPoint: join(ROOT, 'src', 'index.jsx'), publicDir: PUB });
const composition = await selectComposition({ serveUrl, id: 'Pub', inputProps: props, browserExecutable: CHROME });
const nom = `campconnect-${cible === 'ger' ? 'gerants' : 'vacanciers'}-${S.format}-${id}`;
const mp4 = join(out, nom + '.mp4'), brut = join(GEN, 'brut.mp4');
await renderMedia({ composition, serveUrl, codec: 'h264', outputLocation: brut, inputProps: props, browserExecutable: CHROME, crf: 20, audioBitrate: '160k', concurrency: 4 });
// Moins de 7 Mo : limite d'envoi du connecteur Google Drive.
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', brut, '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', '3000k', '-bufsize', '6000k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', mp4]);

const corps = scenes.filter(s => s.type !== 'cta' && s !== scenes[0] || s.type === 'bulle').map(s => '✅ ' + (s.text || s.apres || s.r)).join('\n');
const titre = scenes[0].text || scenes[0].q;
const legende = S.legende || `${titre}\n\n${corps}\n\n${S.cta.text} 👉 campconnect.fr\n\n${TAGS[cible]}\n`;
await writeFile(join(out, nom + '.txt'), legende);
console.log(JSON.stringify({ mp4, legende: join(out, nom + '.txt'), format: S.format, voix: `${vn}-${locuteur}`, ambiance, police: style.police.f, style: style.legende, transition: style.transition }));
