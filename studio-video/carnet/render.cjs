// Rendu « Carnet de route » : node render.cjs <travail> <sortie.mp4> [t1,t2,...]  (stills si des temps sont donnés)
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const { chromium } = require(path.join(__dirname, '..', 'app', 'node_modules', 'playwright'));
const [W, OUT, STILLS] = process.argv.slice(2);
(async () => {
  const exe = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
  const b = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined });
  const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.goto('file://' + path.resolve(W, 'film.html'));
  await p.waitForFunction('window.__ready'); await p.evaluate(() => document.fonts.ready);
  const T = await p.evaluate('window.TL.T');
  if (STILLS) {
    for (const t of STILLS.split(',').map(Number)) {
      await p.evaluate(t => window.seek(t), t);
      await p.screenshot({ path: path.join(path.dirname(OUT), `still_${t.toFixed(2)}.jpg`), type: 'jpeg', quality: 90 });
    }
    return b.close();
  }
  const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(T * 30);
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => window.seek(t), i / 30);
    const buf = await p.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 90 === 0) console.log(`  ${i}/${n}`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
})().catch(e => { console.error('ÉCHEC rendu :', e.message); process.exit(1); });
