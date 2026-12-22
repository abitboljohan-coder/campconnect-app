// Documentaire animalier : le gérant de camping fait le mort. Court (≤ 15 s), une seule idée.
import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { C, Perso, Pin, Tente, Caravane } from './dessin.jsx';
import { Titre, Telephone, Loupe, Balayage, Fin, TEXTE, TITRE, res, cl } from './commun.jsx';
import temps from './safari.temps.json';
const T = temps.phrases;
export const dureeSafari = Math.round(temps.duree * 30);
const G = { haut: C.saumon, bas: '#C9A877', peau: '#EDB48C', badge: true }, tg = { cheveux: '#5a3a26', coupe: 'court', moustache: true };

const Herbes = ({ t, y, k = 1, c = '#1c4a34', n = 26, v = 1 }) => <g>{Array.from({ length: n }, (_, i) => { const x = (i + 0.5) / n * 1240 - 80, h = (190 + (i * 73) % 170) * k, p = Math.sin(t * 2.2 * v + i * 0.8) * 22 + ((i * 37) % 60) - 30; return <path key={i} d={`M${x - 26} ${y}Q${x - 6 + p * 0.3} ${y - h * 0.6} ${x + p} ${y - h}Q${x + 16 + p * 0.3} ${y - h * 0.5} ${x + 30} ${y}Z`} fill={i % 3 ? c : '#2f6b47'} />; })}</g>;
const Fond = () => <g><defs><linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F2A65A" /><stop offset=".5" stopColor="#FFD98A" /><stop offset="1" stopColor="#FFF0C2" /></linearGradient></defs>
  <rect x="-300" y="-300" width="1700" height="2500" fill="url(#ciel)" /><circle cx="800" cy="900" r="150" fill="#fff6d8" />
  <path d="M-300 1180Q100 1040 480 1140T1400 1080V2200H-300Z" fill="#a9b765" /><Pin x={60} y={1270} k={1.15} c="#4d7a4a" /><Pin x={1010} y={1240} k={1.3} c="#4d7a4a" /><Caravane x={300} y={1300} k={0.62} /><Tente x={800} y={1300} k={0.8} c="#3f8f7c" />
  <path d="M-300 1290Q300 1230 700 1290T1400 1270V2200H-300Z" fill="#8fa552" /></g>;
const Bouee = ({ y = -330 }) => <g transform={`translate(0 ${y})`}><path d="M-128 0A128 44 0 0 0 128 0L128 26A128 52 0 0 1 -128 26Z" fill="#ff8fa3" /><path d="M-112 10Q-190 -30 -168 -130Q-150 -190 -196 -186" stroke="#ff8fa3" strokeWidth="36" fill="none" strokeLinecap="round" /><path d="M-204 -204L-240 -168L-196 -168Z" fill="#23302b" /><circle cx="-184" cy="-190" r="6" fill="#23302b" /></g>;

const Plaine = ({ t, id, s }) => {
  const arrive = id === 'accroche' ? 0 : id === 'p1' ? interpolate(t, [0.1, 1.0], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) }) : 1;
  const chute = id === 'p2' ? interpolate(t, [0.3, 0.66], [0, 1], { ...cl, easing: Easing.in(Easing.quad) }) : 0;
  const zoom = id === 'accroche' ? 1.42 + t * 0.05 : id === 'p1' ? 1.05 + t * 0.02 : 1.12 + t * 0.03, sec = id === 'p2' && t > 0.66 && t < 0.95 ? Math.sin(t * 90) * 14 * (0.95 - t) / 0.3 : 0;
  const cx = id === 'accroche' ? 540 : 540, pas = arrive > 0 && arrive < 0.98 ? Math.abs(Math.sin(t * 12)) * 22 : 0;
  return <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
    <g transform={`translate(${cx} ${1300 + sec}) scale(${zoom}) translate(-540 -1300)`}><Fond />
      {chute < 1 ? <g transform={`rotate(${-86 * chute} 330 1620)`}><Perso id="gerant" t={t} x={id === 'accroche' ? 540 : 330} y={id === 'accroche' ? 1770 : 1660} k={0.92} {...G}
          mainG={id === 'p2' ? [-185, -610] : [-120, -300]} mainD={id === 'p2' ? [185, -610] : [120, -300]}
          tete={{ ...tg, expr: id === 'accroche' ? 'inquiet' : 'etonne', regard: [id === 'accroche' ? (t % 1.1 < 0.55 ? -1 : 1) : 1, 0] }} /></g>
        : null}
      {id !== 'accroche' ? <Perso id="vacancier" t={t} x={1330 - 470 * arrive} y={1610 - pas} k={0.92} haut="#FFD166" motif={C.saumon} bas={C.turquoise} peau="#F2B79A" chaussettes ventre={16} mainG={[-120, -250]} mainD={[120, -250]} sensD={-1} penche={id === 'p2' ? -7 * res(t, 0.9) : 0}
        tete={{ coupe: 'bob', couvre: C.saumon, expr: id === 'p2' ? 'inquiet' : 'content', regard: [-0.9, id === 'p2' ? 0.8 : 0] }} devant={<Bouee />} /> : null}
      {chute === 1 ? <g transform="translate(800 1660) rotate(-88)"><Perso id="gerant" t={0} x={0} y={0} k={0.92} {...G} mainG={[-150, -300]} mainD={[60, -240]} tete={{ ...tg, expr: 'las', dort: 0.06 }} /></g> : null}
      <Herbes t={t} y={id === 'accroche' ? 1800 : 1880} k={id === 'accroche' ? 1.55 : id === 'p2' ? 0.62 : 1} v={id === 'p1' ? 2 : 1} />
      {id === 'p2' && t > 0.9 ? [0, 1, 2].map(i => { const a = t * 3 + i * 2.1; return <path key={i} d="M0 0Q-16 -20 -30 -6Q-18 6 0 0Q16 -20 30 -6Q18 6 0 0" transform={`translate(${210 + Math.cos(a) * 130} ${1470 + Math.sin(a * 1.7) * 50}) scale(${1 + 0.3 * Math.sin(t * 24)} 1)`} fill={[C.saumon, C.lime, C.turquoise][i]} stroke={C.encre} strokeWidth="3" />; }) : null}
    </g>
    {id === 'accroche' ? <g><Herbes t={s} y={2060} k={1.9} c="#12352a" n={18} /><path fillRule="evenodd" d="M-10 -10H1090V1930H-10ZM350 1240m-420 0a420 420 0 1 0 840 0a420 420 0 1 0 -840 0Z" fill="none" /></g> : null}
  </svg>;
};
// Jumelles : le plan d'ouverture est observé de loin.
const Jumelles = ({ t }) => { const x = Math.sin(t * 2.1) * 8, y = Math.cos(t * 1.7) * 8; return <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}><defs><mask id="jum"><rect width="1080" height="1920" fill="#fff" /><g transform={`translate(${x} ${y})`}><circle cx="330" cy="1220" r="430" fill="#000" /><circle cx="750" cy="1220" r="430" fill="#000" /></g></mask></defs><rect width="1080" height="1920" fill="#0d1f1a" mask="url(#jum)" /></svg>; };

export const Safari = () => {
  const s = useCurrentFrame() / 30, S = k => k === 'accroche' ? 0 : T[k][0] - 0.08;
  const id = [...Object.keys(T)].reverse().find(k => s >= S(k)) || 'accroche', t = id === 'question' ? s - S('offre') : s - S(id), tq = S('question') - S('offre');
  return <AbsoluteFill style={{ background: C.foret, overflow: 'hidden' }}>
    <Audio src={staticFile('gerants/safari.m4a')} />
    {id === 'accroche' ? <AbsoluteFill><Plaine t={t} id={id} s={s} /><Jumelles t={t} /><Titre t={t} top={230} lignes={[{ t: 'Le gérant de camping', s: 92, c: '#fff' }, { t: 'dans son', s: 92, c: C.lime }, { t: 'milieu naturel', s: 124, c: C.lime }]} /></AbsoluteFill> : null}
    {id === 'p1' ? <AbsoluteFill><Plaine t={t} id={id} s={s} /><Titre t={t} top={230} lignes={[{ t: 'Un vacancier', s: 118, c: C.encre, d: 0 }, { t: 'approche…', s: 118, c: '#fff', fond: C.saumon, d: 0.2, r: -2 }]} />
      {t > 0.95 ? <div style={{ position: 'absolute', top: 640, right: 70, background: '#fff', borderRadius: 48, padding: '26px 44px 32px', fontFamily: TEXTE, fontSize: 58, lineHeight: 1.15, color: C.encre, transform: `scale(${res(t, 0.95, { damping: 10 })}) rotate(2deg)`, transformOrigin: '80% 100%', textAlign: 'center' }}>La piscine ouvre<br />à quelle heure ?</div> : null}</AbsoluteFill> : null}
    {id === 'p2' ? <AbsoluteFill><Plaine t={t} id={id} s={s} /><Titre t={t} top={230} lignes={[{ t: 'Le gérant', s: 118, c: C.encre, d: 0 }, { t: 'fait le mort.', s: 148, c: C.encre, fond: C.lime, d: 0.6, r: -2 }]} /></AbsoluteFill> : null}
    {id === 'a1' ? <AbsoluteFill style={{ background: C.turquoise }}><Titre t={t} top={220} lignes={[{ t: 'L’appli répond', s: 118, c: C.foret, d: 0 }, { t: 'à sa place.', s: 118, c: C.foret, d: 0.12 }]} /><Telephone t={t} src="infos" y={560} w={680} voile={0.5 * res(t, 0.35)} /><Loupe t={t} d={0.45} src="infos" zone={[13, 156, 364, 68]} top={880} w={930} /><Balayage t={t} c={C.lime} /></AbsoluteFill> : null}
    {id === 'offre' || id === 'question' ? <AbsoluteFill style={{ background: C.foret }}><svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}><path d="M0 1640Q300 1580 600 1640T1080 1610V1920H0Z" fill="#2f6b47" />
      <g transform="translate(900 1690) rotate(-88)"><Perso id="gerant" t={0} x={0} y={0} k={0.95} {...G} mainG={[-150, -300]} mainD={[60, -240]} tete={{ ...tg, expr: t > tq + 0.35 ? 'etonne' : 'las', dort: t > tq + 0.35 ? 1 : 0.06, regard: [0, -0.9] }} /></g><Herbes t={s} y={1960} k={0.85} c="#12352a" /></svg>
      <Fin t={t} tq={tq} question="Et toi, tu fais le mort ?" /><Balayage t={t} c={C.saumon} /></AbsoluteFill> : null}
  </AbsoluteFill>;
};
