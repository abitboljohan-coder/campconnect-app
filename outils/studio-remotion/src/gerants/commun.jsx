// Briques communes des vidéos « gérants » : titres, téléphone avec vraies captures, compteur, fin.
import React from 'react';
import { Img, staticFile, interpolate, spring, Easing } from 'remotion';
import { C } from './dessin.jsx';
export const TITRE = "'Jakarta Titre', sans-serif", TEXTE = "'DM Sans Gras', sans-serif";
export const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
export const res = (t, d = 0, o = {}) => spring({ frame: Math.max(0, (t - d) * 30), fps: 30, config: { damping: 13, stiffness: 170, ...o } });

// lignes : [{ t: texte, c: couleur, s: taille, d: délai, fond: couleur du bloc }]
export const Titre = ({ t, lignes, top = 250, taille = 92 }) => (
  <div style={{ position: 'absolute', top, left: 80, right: 80, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
    {lignes.map((l, i) => { const p = l.d === undefined ? 1 : res(t, l.d); return <div key={i} style={{ fontFamily: TITRE, fontSize: l.s || taille, lineHeight: 1.12, letterSpacing: '-.025em', color: l.c || C.creme, textAlign: 'center', whiteSpace: 'nowrap', opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 46}px) scale(${0.86 + 0.14 * p}) rotate(${l.r || 0}deg)`, ...(l.fond ? { background: l.fond, padding: '8px 34px 14px', borderRadius: 26, marginTop: 10 } : {}) }}>{l.t}</div>; })}
  </div>
);

// Vraie capture (390 x 844 unités). `zoom` : morceau [x, y, l, h] de la même capture, agrandi devant.
const L = 390, H = 844;
export const Telephone = ({ t, src, y = 730, w = 640, voile = 0, children }) => {
  const p = res(t, 0.02, { damping: 16 }), k = w / L;
  return <div style={{ position: 'absolute', left: 540 - w / 2 - 20, top: y + (1 - p) * 700, width: w + 40, height: H * k + 40, borderRadius: 92, background: '#0d1513', padding: 20, transform: `rotate(${(1 - p) * 7}deg)`, boxShadow: '0 50px 110px rgba(10,25,20,.45)' }}>
    <div style={{ position: 'relative', width: w, height: H * k, borderRadius: 72, overflow: 'hidden' }}>
      <Img src={staticFile(`gerants/${src}.jpg`)} style={{ width: w, display: 'block' }} />
      <div style={{ position: 'absolute', inset: 0, background: C.foret, opacity: voile }} />
      {children ? <svg viewBox={`0 0 ${L} ${H}`} style={{ position: 'absolute', inset: 0, width: w, height: H * k }}>{children}</svg> : null}
    </div></div>;
};
export const Loupe = ({ t, d = 0.35, src, zone, top, w = 900, r = 40, tourne = 0, gauche }) => {
  const [x, y, l, h] = zone, k = w / l, p = res(t, d, { damping: 11 });
  return <div style={{ position: 'absolute', left: gauche ?? 540 - w / 2, top, width: w, height: h * k, borderRadius: r, overflow: 'hidden', opacity: Math.min(1, p * 2), transform: `scale(${0.55 + 0.45 * p}) rotate(${tourne * p}deg)`, boxShadow: `0 0 0 10px ${C.lime}, 0 40px 80px rgba(10,25,20,.5)` }}>
    <Img src={staticFile(`gerants/${src}.jpg`)} style={{ position: 'absolute', width: L * k, left: -x * k, top: -y * k }} /></div>;
};
export const Etiquette = ({ t, d = 0.6, top, texte, fond = C.lime, c = C.encre, r = -3 }) => { const p = res(t, d, { damping: 10 }); return <div style={{ position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}><div style={{ fontFamily: TEXTE, fontSize: 54, color: c, background: fond, padding: '16px 40px', borderRadius: 99, transform: `scale(${p}) rotate(${r}deg)`, boxShadow: '0 16px 36px rgba(10,25,20,.3)' }}>{texte}</div></div>; };
export const Balayage = ({ t, c }) => t < 0.34 ? <div style={{ position: 'absolute', inset: '-10% -40%', background: c, transform: `translateX(${interpolate(t, [0, 0.34], [0, 150], { ...cl, easing: Easing.in(Easing.quad) })}%) skewX(-14deg)` }} /> : null;

export const Fin = ({ t, tq, question }) => {
  const p = res(t, 0.05), q = res(t, tq, { damping: 10 });
  return <div style={{ position: 'absolute', inset: 0 }}>
    <div style={{ position: 'absolute', top: 210, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26, opacity: p }}>
      <div style={{ width: 118, height: 118, borderRadius: 32, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Img src={staticFile('img/logo.png')} style={{ width: 92 }} /></div>
      <div style={{ fontFamily: TITRE, fontSize: 74, letterSpacing: '-.03em', color: C.creme }}>CampConnect</div></div>
    <Titre t={t} top={400} lignes={[{ t: 'Gratuit', s: 176, c: C.encre, fond: C.lime, d: 0.12, r: -2 }, { t: 'toute la saison 2027', s: 82, d: 0.3 }, { t: 'pour les 5 premiers', s: 82, d: 0.42 }, { t: 'campings', s: 82, d: 0.48 }]} />
    <div style={{ position: 'absolute', top: 985, left: 0, right: 0, textAlign: 'center', fontFamily: TEXTE, fontSize: 62, color: C.turquoise, opacity: res(t, 0.7) }}>contact@campconnect.fr</div>
    {t >= tq ? <div style={{ position: 'absolute', top: 1120, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}><div style={{ fontFamily: TITRE, fontSize: 74, letterSpacing: '-.02em', color: '#fff', whiteSpace: 'nowrap', background: C.saumon, padding: '24px 50px 32px', borderRadius: 44, transform: `scale(${q}) rotate(-2deg)` }}>{question}</div></div> : null}
  </div>;
};
