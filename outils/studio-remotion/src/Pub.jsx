import React, { createContext, useContext } from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
// Polices installées sur la machine par render.mjs (polices/*.ttf).
const F6 = "'Poppins SemiBold', 'Poppins', sans-serif";
const X = 12; // images de chevauchement entre deux scènes
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const Style = createContext({ police: { f: "'Poppins ExtraBold', sans-serif", k: 0.56 }, legende: 'pastille', transition: 'fondu' });

export const dureePub = p => p.scenes.reduce((s, sc) => s + sc.dur, 0) - X * (p.scenes.length - 1);

function couper(text, size, k, larg = 880) {
  text = text.replace(/ ([:;?!»])/g, '\u00A0$1').replace(/« /g, '«\u00A0');
  const max = Math.floor(larg / (size * k)), out = [];
  let l = '';
  for (const m of text.split(' ')) { const t = l ? l + ' ' + m : m; if (t.length > max && l) { out.push(l); l = m; } else l = t; }
  if (l) out.push(l);
  // pas de mot seul sur la dernière ligne
  if (out.length > 1 && !out[out.length - 1].includes(' ')) { const p = out[out.length - 2].split(' '); if (p.length > 2) { out[out.length - 1] = p.pop() + ' ' + out[out.length - 1]; out[out.length - 2] = p.join(' '); } }
  return out;
}
const taille = t => (t.length > 60 ? 70 : t.length > 40 ? 82 : 96);

// Texte qui arrive mot par mot, dans l'un des 4 styles de légende.
const Mots = ({ text, th, size, delay = 0, larg }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const { police, legende } = useContext(Style);
  const sz = police.maj ? size * 1.12 : size;
  const lignes = couper(police.maj ? text.toUpperCase() : text, sz, police.k, larg);
  let k = 0;
  const fond = { pastille: th.c, bandeau: 'transparent', contour: 'transparent', surligne: 'transparent' }[legende];
  const encre = legende === 'pastille' ? '#15120a' : '#fff';
  const bloc = legende === 'bandeau' ? { background: th.c, padding: `${sz * 0.3}px ${sz * 0.4}px`, width: 1080, marginLeft: -80, marginRight: -80, transform: `skewY(-3deg)` } : {};
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: sz * 0.14, ...bloc }}>
      {lignes.map((l, i) => (
        <div key={i} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: sz * 0.24, background: fond, borderRadius: sz * 0.28, padding: legende === 'pastille' ? `${sz * 0.1}px ${sz * 0.36}px` : 0 }}>
          {l.split(' ').map((m, j) => {
            const s = spring({ frame: f - delay - (k++) * 3, fps, config: { damping: 14, stiffness: 160 } });
            const deco = legende === 'contour' ? { textShadow: [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1.4], [0, -1.4], [1.4, 0], [-1.4, 0]].map(([x, y]) => `${x * sz * 0.05}px ${y * sz * 0.05}px 0 #111`).join(',') + `, 0 ${sz * 0.12}px ${sz * 0.1}px rgba(0,0,0,.4)` }
              : legende === 'surligne' ? { backgroundImage: `linear-gradient(transparent 55%, ${th.c} 55%, ${th.c} 92%, transparent 92%)`, textShadow: '0 3px 12px rgba(0,0,0,.45)' }
              : legende === 'bandeau' ? { color: '#15120a' } : {};
            return <span key={j} style={{ fontFamily: police.f, fontSize: sz, lineHeight: 1.16, color: encre, opacity: s, transform: `translateY(${(1 - s) * sz * 0.6}px) scale(${0.7 + 0.3 * s})`, display: 'inline-block', ...deco }}>{m}</span>;
          })}
        </div>
      ))}
    </div>
  );
};

// Entrée de scène : la nouvelle recouvre l'ancienne.
const Entree = ({ premier, children }) => {
  const f = useCurrentFrame();
  const { transition } = useContext(Style);
  const p = premier ? 1 : interpolate(f, [0, X], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const st = transition === 'glisse' ? { transform: `translateX(${(1 - p) * 1080}px)` }
    : transition === 'zoom' ? { opacity: p, transform: `scale(${1.3 - 0.3 * p})` }
    : transition === 'volet' ? { clipPath: `inset(0 0 ${(1 - p) * 100}% 0)` }
    : { opacity: p };
  return <AbsoluteFill style={st}>{children}</AbsoluteFill>;
};

const Badge = ({ text, th, delay = 0 }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const { police } = useContext(Style);
  const s = spring({ frame: f - delay, fps, config: { damping: 9, stiffness: 140 } });
  const rond = text.length <= 2;
  return <div style={{ fontFamily: police.f, fontSize: rond ? 96 : 60, color: '#15120a', background: th.c, borderRadius: 999, minWidth: rond ? 150 : 0, height: rond ? 150 : 100, padding: rond ? 0 : '0 44px', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${s}) rotate(${(1 - s) * -30}deg)`, boxShadow: '0 16px 40px rgba(0,0,0,.35)', marginBottom: 26 }}>{text}</div>;
};

const Accroche = ({ sc, th }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, sc.dur], [1.05, 1.22]);
  if (sc.geant) return ( // accroche sur fond uni, texte énorme
    <AbsoluteFill style={{ background: `linear-gradient(150deg, ${th.a}, ${th.b})`, justifyContent: 'center', alignItems: 'center', padding: 70 }}>
      <Mots text={sc.text} th={th} size={taille(sc.text) * 1.15} delay={4} />
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill style={{ background: th.b }}>
      <Img src={staticFile(sc.photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})` }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.15) 0%, rgba(0,0,0,.55) 100%)' }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: 80 }}>
        <Mots text={sc.text} th={th} size={taille(sc.text)} delay={6} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Téléphone qui monte ; `part` = part visible de l'écran ; `zoom` = haut|milieu|bas, grossit cette zone.
const Telephone = ({ src, dur, w = 700, part = 0.7, zoom }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const s = spring({ frame: f - 4, fps, config: { damping: 16, stiffness: 90 } });
  const h = w * 2.164, r = w / 8;
  const defile = zoom ? 0 : interpolate(f, [25, dur - 10], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const g = zoom ? interpolate(f, [30, 55], [1, 1.35], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 1;
  const oy = { haut: 15, milieu: 50, bas: 85 }[zoom] ?? 50;
  return (
    <div style={{ width: w + w * 0.05, height: h * part + w * 0.05, borderRadius: r + 16, background: '#0b0b0b', padding: w * 0.025, boxShadow: '0 50px 90px rgba(0,0,0,.45)',
      transform: `perspective(1600px) translateY(${(1 - s) * 900}px) rotateX(${(1 - s) * 25}deg) rotate(${(1 - s) * -6}deg)` }}>
      <div style={{ width: w, height: h * part, borderRadius: r, overflow: 'hidden', background: '#fff' }}>
        <Img src={staticFile(src)} style={{ width: w, transform: `translateY(${-defile * h * 0.1}px) scale(${g})`, transformOrigin: `50% ${oy * part}%` }} />
      </div>
    </div>
  );
};

const Fonction = ({ sc, th, i, n }) => {
  const f = useCurrentFrame();
  const flou = interpolate(f, [0, sc.dur], [1.1, 1.2]);
  const petit = sc.badge || sc.text.length > 40;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${th.a}, ${th.b})` }}>
      <Img src={staticFile(sc.photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.22, filter: 'blur(18px)', transform: `scale(${flou})` }} />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: sc.badge ? 140 : 170, paddingLeft: 60, paddingRight: 60 }}>
        {sc.badge ? <Badge text={sc.badge} th={th} /> : null}
        <Mots text={sc.text} th={th} size={taille(sc.text) * (sc.badge ? 0.8 : 0.9)} delay={sc.badge ? 8 : 2} />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 125 }}>
        <Telephone src={sc.screen} dur={sc.dur} w={petit ? 600 : 700} zoom={sc.zoom} />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 70 }}>
        <div style={{ display: 'flex', gap: 14 }}>
          {Array.from({ length: n }, (_, k) => <div key={k} style={{ width: k === i ? 46 : 14, height: 14, borderRadius: 7, background: k === i ? th.c : 'rgba(255,255,255,.45)' }} />)}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Question d'un vacancier en bulle (avec « … en train d'écrire »), puis réponse, puis l'écran.
const Bulle = ({ sc, th }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const { police } = useContext(Style);
  const q = spring({ frame: f - 22, fps, config: { damping: 13 } }), rep = spring({ frame: f - 50, fps, config: { damping: 13 } });
  const points = f < 22;
  const bulle = (txt, s, moi) => (
    <div style={{ alignSelf: moi ? 'flex-start' : 'flex-end', maxWidth: 820, background: moi ? '#fff' : th.c, color: '#15120a', fontFamily: police.f, fontSize: 58, lineHeight: 1.2, padding: '30px 40px', borderRadius: 46,
      [moi ? 'borderBottomLeftRadius' : 'borderBottomRightRadius']: 10, opacity: s, transform: `translateY(${(1 - s) * 60}px) scale(${0.85 + 0.15 * s})`, boxShadow: '0 14px 34px rgba(0,0,0,.25)' }}>{police.maj ? txt.toUpperCase() : txt}</div>
  );
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${th.a}, ${th.b})` }}>
      <AbsoluteFill style={{ padding: '200px 70px 0', display: 'flex', flexDirection: 'column', gap: 34 }}>
        {points ? <div style={{ alignSelf: 'flex-start', background: '#fff', borderRadius: 46, padding: '34px 44px', display: 'flex', gap: 16 }}>
          {[0, 1, 2].map(k => <div key={k} style={{ width: 24, height: 24, borderRadius: 12, background: '#888', transform: `translateY(${Math.sin((f + k * 4) / 3) * 8}px)` }} />)}
        </div> : bulle(sc.q, q, true)}
        {bulle(sc.r, rep, false)}
      </AbsoluteFill>
      {sc.screen ? <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 70 }}>
        <Sequence from={40} layout="none"><Telephone src={sc.screen} dur={sc.dur - 40} w={640} part={0.62} /></Sequence>
      </AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

// Écran coupé en deux : l'avant en gris, l'après en couleur avec l'écran.
const Split = ({ sc, th }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const { police } = useContext(Style);
  const a = spring({ frame: f, fps, config: { damping: 15 } }), b = spring({ frame: f - 28, fps, config: { damping: 15 } });
  const barre = interpolate(f, [14, 26], [0, 100], clamp);
  const etiquette = (t, fond, ink) => <div style={{ fontFamily: police.f, fontSize: 44, color: ink, background: fond, borderRadius: 999, padding: '8px 34px', marginBottom: 22 }}>{t}</div>;
  return (
    <AbsoluteFill style={{ background: th.b }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 760, transform: `translateY(${(1 - a) * -760}px)`, overflow: 'hidden' }}>
        <Img src={staticFile(sc.photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) brightness(.5)' }} />
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', padding: '120px 70px 0' }}>
          {etiquette('AVANT', 'rgba(255,255,255,.85)', '#333')}
          <div style={{ position: 'relative', fontFamily: police.f, fontSize: 62, color: '#eee', textAlign: 'center', lineHeight: 1.2 }}>
            {police.maj ? sc.avant.toUpperCase() : sc.avant}
            <div style={{ position: 'absolute', left: 0, top: '50%', height: 8, width: `${barre}%`, background: '#ff5a5a', borderRadius: 4 }} />
          </div>
        </AbsoluteFill>
      </div>
      <div style={{ position: 'absolute', top: 760, left: 0, right: 0, bottom: 0, background: `linear-gradient(160deg, ${th.a}, ${th.b})`, transform: `translateY(${(1 - b) * 1160}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 50 }}>
        {etiquette('APRÈS', th.c, '#15120a')}
        <div style={{ padding: '0 60px' }}><Mots text={sc.apres} th={th} size={58} delay={36} larg={940} /></div>
        <div style={{ position: 'absolute', bottom: 60 }}><Telephone src={sc.screen} dur={sc.dur} w={560} part={0.5} /></div>
      </div>
      <div style={{ position: 'absolute', top: 752, left: 0, right: 0, height: 16, background: th.c, transform: `scaleX(${b})` }} />
    </AbsoluteFill>
  );
};

const Fin = ({ sc, th }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const { police } = useContext(Style);
  const logo = spring({ frame: f - 2, fps, config: { damping: 10, stiffness: 120 } });
  const url = spring({ frame: f - 34, fps });
  const pouls = 1 + 0.03 * Math.sin(f / 5);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 35%, ${th.a}, ${th.b})`, alignItems: 'center', justifyContent: 'center', gap: 60, padding: '0 60px' }}>
      <div style={{ transform: `scale(${logo})`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        <div style={{ width: 260, height: 260, borderRadius: 64, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 30px 60px rgba(0,0,0,.3)' }}>
          <Img src={staticFile('img/logo.png')} style={{ width: 200 }} />
        </div>
        <div style={{ fontFamily: police.f, fontSize: 92, color: '#fff' }}>CampConnect</div>
      </div>
      <Mots text={sc.text} th={th} size={76} delay={14} />
      <div style={{ opacity: url, transform: `scale(${url * pouls})`, fontFamily: police.f, fontSize: 64, color: th.b, background: '#fff', borderRadius: 60, padding: '18px 52px' }}>campconnect.fr</div>
      {sc.sub ? <div style={{ opacity: url, fontFamily: F6, fontWeight: 600, fontSize: 40, color: 'rgba(255,255,255,.9)', textAlign: 'center' }}>{sc.sub}</div> : null}
    </AbsoluteFill>
  );
};

export const Pub = props => {
  const { scenes, theme: th, music, style } = props;
  const f = useCurrentFrame(), total = dureePub(props);
  const feats = scenes.filter(s => s.type === 'feat');
  const st = { ...useContext(Style), ...style };
  let from = 0;
  return (
    <Style.Provider value={st}>
      <AbsoluteFill style={{ background: th.b, fontFamily: st.police.f }}>
        {music ? <Audio src={staticFile(music)} volume={v => interpolate(v, [0, 15, total - 30, total], [0, 0.22, 0.22, 0], clamp)} /> : null}
        {scenes.map((sc, i) => {
          const start = from; from += sc.dur - X;
          const Scene = { hook: Accroche, cta: Fin, bulle: Bulle, split: Split }[sc.type] || Fonction;
          return (
            <Sequence key={i} from={start} durationInFrames={sc.dur}>
              <Entree premier={i === 0}><Scene sc={sc} th={th} i={feats.indexOf(sc)} n={feats.length} /></Entree>
              {sc.voice ? <Sequence from={8}><Audio src={staticFile(sc.voice)} volume={1} /></Sequence> : null}
            </Sequence>
          );
        })}
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, height: 10, width: `${(f / total) * 100}%`, background: th.c }} />
          <div style={{ position: 'absolute', top: 54, left: 54, display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 70, height: 70, borderRadius: 18, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Img src={staticFile('img/logo.png')} style={{ width: 54 }} /></div>
            <span style={{ fontFamily: st.police.f, fontSize: 38, color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,.4)' }}>CampConnect</span>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </Style.Provider>
  );
};
