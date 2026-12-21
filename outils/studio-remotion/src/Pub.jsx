import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
// Police installée sur la machine par render.mjs (polices/*.ttf).
const fontFamily = "'Poppins ExtraBold', 'Poppins', sans-serif";
const F6 = "'Poppins SemiBold', 'Poppins', sans-serif";
const X = 12; // images de fondu entre deux scènes
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

export const dureePub = p => p.scenes.reduce((s, sc) => s + sc.dur, 0) - X * (p.scenes.length - 1);

// Texte qui arrive mot par mot, sur des pastilles.
const Mots = ({ text, color, ink, size, delay = 0, accent }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const lignes = couper(text, size);
  let k = 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: size * 0.18 }}>
      {lignes.map((l, i) => (
        <div key={i} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: size * 0.24, background: color, borderRadius: size * 0.28, padding: `${size * 0.1}px ${size * 0.36}px` }}>
          {l.split(' ').map((m, j) => {
            const s = spring({ frame: f - delay - (k++) * 3, fps, config: { damping: 14, stiffness: 160 } });
            const fort = accent && i === lignes.length - 1 && j === l.split(' ').length - 1;
            return <span key={j} style={{ fontFamily, fontWeight: 800, fontSize: size, lineHeight: 1.18, color: fort ? accent : ink, opacity: s, transform: `translateY(${(1 - s) * size * 0.6}px) scale(${0.7 + 0.3 * s})`, display: 'inline-block' }}>{m}</span>;
          })}
        </div>
      ))}
    </div>
  );
};
function couper(text, size) {
  const max = Math.floor(880 / (size * 0.56)), out = [];
  let l = '';
  for (const m of text.split(' ')) { const t = l ? l + ' ' + m : m; if (t.length > max && l) { out.push(l); l = m; } else l = t; }
  if (l) out.push(l);
  // pas de mot seul sur la dernière ligne
  if (out.length > 1 && !out[out.length - 1].includes(' ')) { const p = out[out.length - 2].split(' '); if (p.length > 2) { out[out.length - 1] = p.pop() + ' ' + out[out.length - 1]; out[out.length - 2] = p.join(' '); } }
  return out;
}
const taille = t => (t.length > 60 ? 70 : t.length > 40 ? 82 : 96);

const Fondu = ({ dur, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, X, dur - X, dur], [0, 1, 1, 0], clamp);
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

const Accroche = ({ sc, th }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, sc.dur], [1.05, 1.22]);
  return (
    <AbsoluteFill style={{ background: th.b }}>
      <Img src={staticFile(sc.photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})` }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.15) 0%, rgba(0,0,0,.55) 100%)' }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: 80 }}>
        <Mots text={sc.text} color={th.c} ink="#15120a" size={taille(sc.text)} delay={6} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Telephone = ({ src, dur }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const s = spring({ frame: f - 4, fps, config: { damping: 16, stiffness: 90 } });
  const w = 700, h = w * 2.164;
  const defile = interpolate(f, [25, dur - 10], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <div style={{ width: w + 36, height: h * 0.7 + 36, borderRadius: 86, background: '#0b0b0b', padding: 18, boxShadow: '0 50px 90px rgba(0,0,0,.45)',
      transform: `perspective(1600px) translateY(${(1 - s) * 900}px) rotateX(${(1 - s) * 25}deg) rotate(${(1 - s) * -6}deg)` }}>
      <div style={{ width: w, height: h * 0.7, borderRadius: 70, overflow: 'hidden', background: '#fff' }}>
        <Img src={staticFile(src)} style={{ width: w, transform: `translateY(${-defile * h * 0.1}px)` }} />
      </div>
    </div>
  );
};

const Fonction = ({ sc, th, i, n }) => {
  const f = useCurrentFrame();
  const flou = interpolate(f, [0, sc.dur], [1.1, 1.2]);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${th.a}, ${th.b})` }}>
      <Img src={staticFile(sc.photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.22, filter: 'blur(18px)', transform: `scale(${flou})` }} />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 170 }}>
        <Mots text={sc.text} color={th.c} ink="#15120a" size={taille(sc.text) * 0.9} delay={2} />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 125 }}>
        <Telephone src={sc.screen} dur={sc.dur} />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 70 }}>
        <div style={{ display: 'flex', gap: 14 }}>
          {Array.from({ length: n }, (_, k) => <div key={k} style={{ width: k === i ? 46 : 14, height: 14, borderRadius: 7, background: k === i ? th.c : 'rgba(255,255,255,.45)' }} />)}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Fin = ({ sc, th }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const logo = spring({ frame: f - 2, fps, config: { damping: 10, stiffness: 120 } });
  const url = spring({ frame: f - 34, fps });
  const pouls = 1 + 0.03 * Math.sin(f / 5);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 35%, ${th.a}, ${th.b})`, alignItems: 'center', justifyContent: 'center', gap: 60 }}>
      <div style={{ transform: `scale(${logo})`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        <div style={{ width: 260, height: 260, borderRadius: 64, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 30px 60px rgba(0,0,0,.3)' }}>
          <Img src={staticFile('img/logo.png')} style={{ width: 200 }} />
        </div>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 92, color: '#fff' }}>CampConnect</div>
      </div>
      <Mots text={sc.text} color={th.c} ink="#15120a" size={76} delay={14} />
      <div style={{ opacity: url, transform: `scale(${url * pouls})`, fontFamily, fontWeight: 800, fontSize: 64, color: th.b, background: '#fff', borderRadius: 60, padding: '18px 52px' }}>campconnect.fr</div>
      {sc.sub ? <div style={{ opacity: url, fontFamily: F6, fontWeight: 600, fontSize: 40, color: 'rgba(255,255,255,.9)' }}>{sc.sub}</div> : null}
    </AbsoluteFill>
  );
};

export const Pub = props => {
  const { scenes, theme: th, music } = props;
  const f = useCurrentFrame(), total = dureePub(props);
  const feats = scenes.filter(s => s.type === 'feat');
  let from = 0;
  return (
    <AbsoluteFill style={{ background: th.b, fontFamily }}>
      {music ? <Audio src={staticFile(music)} volume={v => interpolate(v, [0, 15, total - 30, total], [0, 0.22, 0.22, 0], clamp)} /> : null}
      {scenes.map((sc, i) => {
        const start = from; from += sc.dur - X;
        return (
          <Sequence key={i} from={start} durationInFrames={sc.dur}>
            <Fondu dur={sc.dur}>
              {sc.type === 'hook' ? <Accroche sc={sc} th={th} /> : sc.type === 'cta' ? <Fin sc={sc} th={th} /> : <Fonction sc={sc} th={th} i={feats.indexOf(sc)} n={feats.length} />}
            </Fondu>
            {sc.voice ? <Sequence from={8}><Audio src={staticFile(sc.voice)} volume={1} /></Sequence> : null}
          </Sequence>
        );
      })}
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, height: 10, width: `${(f / total) * 100}%`, background: th.c }} />
        <div style={{ position: 'absolute', top: 54, left: 54, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 70, height: 70, borderRadius: 18, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Img src={staticFile('img/logo.png')} style={{ width: 54 }} /></div>
          <span style={{ fontFamily, fontWeight: 800, fontSize: 38, color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,.4)' }}>CampConnect</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
