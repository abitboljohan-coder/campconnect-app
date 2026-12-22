import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { C, Tete, Bras, Perso, Pin, Tente, Caravane, Guirlande, Etoiles } from './dessin.jsx';
import { Titre, Telephone, Loupe, Etiquette, Balayage, Fin, TITRE, TEXTE, res } from './commun.jsx';
import temps from './horoscope.temps.json';
const T = temps.phrases;
export const dureeHoroscope = Math.round(temps.duree * 30);
const Scene = ({ children, fond }) => <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, background: fond }}>{children}</svg>;

const Nuit = ({ t }) => <g>
  <defs><linearGradient id="nuit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d1f1a" /><stop offset=".6" stopColor="#23423A" /><stop offset="1" stopColor="#3b6454" /></linearGradient></defs>
  <rect width="1080" height="1920" fill="url(#nuit)" /><Etoiles t={t} />
</g>;

// Madame Sardine, voyante de camping (boucles d'oreilles : des sardines de tente).
const Voyante = ({ t, parle, expr = 'content', boule, y = 0, guirlande = true }) => {
  const o = Math.sin(t * 2.6) * 16, lueur = 0.75 + 0.25 * Math.sin(t * 6);
  const peau = '#E3A67C';
  return <g transform={`translate(0 ${y})`}>
    <defs><radialGradient id="boule" cx=".36" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset=".3" stopColor={C.turquoise} /><stop offset="1" stopColor="#1c6e63" /></radialGradient>
      <radialGradient id="halo"><stop offset="0" stopColor={C.turquoise} stopOpacity=".75" /><stop offset="1" stopColor={C.turquoise} stopOpacity="0" /></radialGradient>
      <linearGradient id="chale" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a5bb0" /><stop offset="1" stopColor="#4b2d6b" /></linearGradient></defs>
    <Pin x={90} y={1340} k={1.5} /><Pin x={1010} y={1330} k={1.7} /><Tente x={860} y={1400} k={1} c="#5b8f7b" lueur />
    {guirlande ? <Guirlande y={650} t={t} /> : null}
    <path d="M250 1660C240 1330 330 1200 540 1190C750 1200 840 1330 830 1660Z" fill="url(#chale)" />
    <path d="M620 1200C760 1220 840 1330 830 1660H700C740 1460 720 1300 620 1200Z" fill="#2f1a48" opacity=".45" />
    <path d="M500 1130V1210Q540 1250 580 1210V1130Z" fill="#b57a50" />
    {[0, 1, 2, 3, 4, 5, 6].map(i => <circle key={i} cx={450 + i * 30} cy={1226 + Math.sin(i / 6 * Math.PI) * 54} r="13" fill={[C.lime, C.saumon, '#FFD98A'][i % 3]} />)}
    <g transform={`translate(540 1040) scale(1.62) rotate(${Math.sin(t * 1.8) * 3})`}>
      <Tete id="voy" t={t} peau={peau} cheveux="#2a1a14" coupe="long" cils expr={expr} parle={parle} regard={[0, 0.35]} />
      <Tete id="voyb" t={t} peau={peau} cheveux="#2a1a14" coupe="turban" cils expr={expr} parle={parle} regard={[Math.sin(t * 1.3) * 0.6, 0.35]} />
      {[-1, 1].map(c => <g key={c} transform={`translate(${c * 68} 24) rotate(${Math.sin(t * 4 + c) * 9})`}><path d="M0 0V58L-4 66M0 6Q12 4 10 16" stroke="#dfe7e4" strokeWidth="6" fill="none" strokeLinecap="round" /></g>)}
    </g>
    <rect x="-20" y="1610" width="1120" height="340" fill="#7a2f45" /><path d="M-20 1610H1100V1650Q1055 1700 1010 1650T920 1650T830 1650T740 1650T650 1650T560 1650T470 1650T380 1650T290 1650T200 1650T110 1650T20 1650T-20 1650Z" fill={C.saumon} />
    <circle cx="540" cy="1490" r="330" fill="url(#halo)" opacity={lueur} />
    <path d="M440 1630Q540 1570 640 1630L660 1660H420Z" fill="#3a2418" /><circle cx="540" cy="1480" r="142" fill="url(#boule)" />
    <path d="M440 1440Q470 1370 540 1356" stroke="#fff" strokeWidth="14" fill="none" strokeLinecap="round" opacity=".8" />
    {boule ? <text x="540" y="1512" textAnchor="middle" fontFamily={TITRE} fontSize="92" fill={C.encre} letterSpacing="-3">{boule}</text>
      : [0, 1, 2].map(i => <ellipse key={i} cx={540 + Math.sin(t * 2 + i * 2) * 56} cy={1490 + Math.cos(t * 1.6 + i * 2) * 46} rx="46" ry="15" fill="#fff" opacity=".3" />)}
    <Bras e={[300, 1350]} m={[372 + o * 0.6, 1470 - o]} sens={1} l={130} peau={peau} manche="#8a5bb0" />
    <Bras e={[780, 1350]} m={[708 - o * 0.6, 1470 + o]} sens={-1} l={130} peau={peau} manche="#5d3a80" />
  </g>;
};

const Signe = ({ t, n, signe, nom, sombre }) => { const p = res(t, 0.05, { damping: 11 }); return <div style={{ position: 'absolute', top: 170, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
  <div style={{ display: 'flex', alignItems: 'center', gap: 22, background: sombre ? C.foret : C.lime, color: sombre ? C.lime : C.encre, borderRadius: 99, padding: '14px 44px 14px 16px', transform: `scale(${p}) rotate(${(1 - p) * -14}deg)` }}>
    <div style={{ width: 84, height: 84, borderRadius: 42, background: sombre ? C.lime : C.foret, color: sombre ? C.foret : C.lime, fontFamily: "'DejaVu Sans'", fontSize: 58, display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>{signe + '\uFE0E'}</div>
    <div style={{ fontFamily: TITRE, fontSize: 58, letterSpacing: '-.02em' }}>{nom}</div><div style={{ fontFamily: TEXTE, fontSize: 44, opacity: 0.7 }}>{n}/4</div></div></div>; };

const GERANT = { haut: C.foret, bas: '#C9A877', peau: '#EDB48C', badge: true };
const teteG = { cheveux: '#5a3a26', coupe: 'court', moustache: true };

const Bulle = ({ t, d, x, y, w, texte, r = 0, cote = 1 }) => { const p = res(t, d, { damping: 10 }); return <g transform={`translate(${x} ${y}) scale(${p}) rotate(${r})`}><rect x={-w / 2} y="-52" width={w} height="104" rx="46" fill="#fff" /><path d={`M${cote * 40} 44L${cote * 74} 92L${cote * 92} 40Z`} fill="#fff" /><text textAnchor="middle" y="17" fontFamily={TEXTE} fontSize="48" fill={C.encre}>{texte}</text></g>; };

const Piscine = ({ t }) => <Scene fond="#8fd6d8">
  <rect width="1080" height="1920" fill="#F6D9A6" /><rect y="1180" width="1080" height="740" fill="#c98f5f" /><path d="M0 1180H1080V1200H0Z" fill="#a8724a" />
  <rect x="640" y="760" width="350" height="300" rx="20" fill="#8a5a3a" /><rect x="660" y="780" width="310" height="260" rx="10" fill="#9fe0e6" /><circle cx="900" cy="850" r="38" fill="#fff4b8" /><path d="M660 960Q740 920 820 960T970 950V1040H660Z" fill="#3fb6c4" />
  <Perso id="gerant" t={t} x={540} y={1640} k={1.12} {...GERANT} mainG={[-46, -540]} mainD={[150, -262]} sensG={1} tete={{ ...teteG, expr: 'las', regard: [t % 1 < 0.5 ? -0.8 : 0.8, 0] }} />
  <path d="M-10 1460H1090V1930H-10Z" fill="#23423A" /><path d="M-10 1430H1090V1480H-10Z" fill="#e9dcc4" /><path d="M-10 1480H1090V1496H-10Z" fill="#0b1a15" opacity=".25" />
  <g transform="translate(850 1430)"><path d="M-46 0Q-46 -52 0 -52T46 0Z" fill="#E9C46A" /><rect x="-58" y="-8" width="116" height="14" rx="7" fill="#8a6a2a" /><circle cy="-56" r="9" fill="#8a6a2a" /></g>
  <Perso id="client-un" t={t} x={150} y={2080} k={1.12} haut="#5EE7C7" peau="#F0C09A" mainG={[-90, -270]} mainD={[190, -500]} sensD={1} tete={{ coupe: 'bob', couvre: C.saumon, expr: 'etonne', regard: [0.9, 0] }} />
  <Perso id="client-b" t={t} x={930} y={2110} k={1.12} haut={C.saumon} motif="#FFD98A" peau="#8d5a3b" mainG={[-190, -500]} sensG={-1} mainD={[90, -270]} tete={{ coupe: 'long', cheveux: '#1d1310', expr: 'etonne', regard: [-0.9, 0], parle: t > 0.8 }} />
  <Bulle t={t} d={0.75} x={270} y={790} w={440} texte="Et la piscine ?" r={-4} /><Bulle t={t} d={1.15} x={800} y={690} w={460} texte="Elle ouvre à… ?" r={3} cote={-1} /><Bulle t={t} d={1.55} x={330} y={650} w={420} texte="La piscine ?" r={3} />
</Scene>;

const Pluie = ({ t }) => { const coule = Math.min(1, t / 2.2), eclair = (t > 0.85 && t < 0.93) || (t > 1.02 && t < 1.12); return <Scene fond="#4d6b74">
  <defs><linearGradient id="gris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c424b" /><stop offset="1" stopColor="#7d9a9c" /></linearGradient></defs>
  <rect width="1080" height="1920" fill="url(#gris)" />
  <Pin x={70} y={1500} k={1.6} c="#2c4a44" /><Pin x={1020} y={1500} k={1.8} c="#2c4a44" /><rect y="1480" width="1080" height="440" fill="#4d6a4c" />
  {[[200, 700], [560, 640], [900, 720]].map(([a, b], i) => <g key={i} transform={`translate(${a + Math.sin(t + i) * 20} ${b})`} fill={i === 1 ? '#3c525b' : '#516a72'}><ellipse rx="190" ry="72" /><circle cx="-60" cy="-46" r="74" /><circle cx="54" cy="-58" r="88" /></g>)}
  <path d="M150 940V1650M650 940V1650" stroke="#5a3b28" strokeWidth="30" /><rect x="90" y="880" width="620" height="560" rx="16" fill="#7a5336" /><rect x="116" y="906" width="568" height="508" rx="8" fill="#c79a63" /><path d="M60 890L400 780L740 890L720 912L400 808L80 912Z" fill="#5a3b28" />
  <g transform={`rotate(${Math.sin(t * 9) * 2.5 + coule * 7} 400 950)`}><path d={`M200 940H600V${1350}Q${540 - coule * 40} ${1330 + coule * 60} 480 1356T340 1350T200 1370Z`} fill="#fbf6ea" />
    <circle cx="400" cy="950" r="13" fill={C.saumon} />
    <text x="400" y="1032" textAnchor="middle" fontFamily={TITRE} fontSize="60" fill={C.saumon}>ANIMATIONS</text>
    {['Pétanque', 'Karaoké', 'Aquagym'].map((x, i) => <g key={x} opacity={1 - coule * 0.45}><text x="250" y={1110 + i * 74} fontFamily={TEXTE} fontSize="50" fill="#2c4a7a">{x}</text>{[0, 1, 2, 3].map(j => <rect key={j} x={262 + j * 58 + i * 9} y={1112 + i * 74} width={9 - j} height={coule * (70 + ((i * 3 + j * 5) % 7) * 22)} rx="4" fill="#2c4a7a" opacity=".7" />)}</g>)}</g>
  <Perso id="gerant" t={t} x={850} y={1690} k={1.12} {...GERANT} mainG={[-150, -430]} mainD={[70, -660]} sensD={1} tete={{ ...teteG, expr: 'inquiet', regard: [-0.9, 0.1] }} />
  <g transform="translate(928 940)"><path d="M0 0V-60" stroke="#e4dccd" strokeWidth="12" /><path d="M-190 -50Q-180 -200 0 -210Q180 -200 190 -50Q142 -84 95 -50Q48 -84 0 -50Q-48 -84 -95 -50Q-142 -84 -190 -50Z" fill={C.saumon} /><path d="M0 -210Q180 -200 190 -50Q142 -84 95 -50Q90 -160 0 -210Z" fill="#b8453a" /></g>
  {Array.from({ length: 90 }, (_, i) => { const a = (i * 197) % 1140, b = ((i * 331 + t * 2300) % 2100) - 100; return <path key={i} d={`M${a} ${b}l-16 66`} stroke="#d8eef2" strokeWidth="5" strokeLinecap="round" opacity=".5" />; })}
  {eclair ? <rect width="1080" height="1920" fill="#fff" opacity=".6" /> : null}
</Scene>; };

const Sanitaires = ({ t }) => { const dir = t < 1.0 ? 0 : 1, p = res(t, 0.35), vibre = Math.sin(t * 22) * 5; return <Scene fond="#9fdcf0">
  <rect width="1080" height="1920" fill="#a9e0ee" /><circle cx="180" cy="720" r="82" fill="#ffe28a" /><path d="M0 1240Q280 1080 560 1210T1080 1150V1920H0Z" fill="#8fbf6a" /><path d="M0 1480H1080V1920H0Z" fill="#c9b27c" />
  <Pin x={90} y={1360} k={1.1} c="#3f7a55" /><Tente x={300} y={1330} k={0.7} c={C.turquoise} /><Pin x={470} y={1320} k={0.8} c="#3f7a55" />
  <g transform="translate(870 1320)"><rect x="-170" y="-330" width="340" height="330" fill="#F4EFE6" /><path d="M-200 -330L0 -440L200 -330Z" fill={C.saumon} /><rect x="-120" y="-200" width="90" height="200" rx="8" fill="#5b8f9c" /><rect x="30" y="-200" width="90" height="200" rx="8" fill="#5b8f9c" /><rect x="-90" y="-304" width="180" height="70" rx="14" fill={C.foret} /><text textAnchor="middle" y="-252" fontFamily={TITRE} fontSize="50" fill={C.lime}>WC</text></g>
  <Perso id="gerant" t={t} x={360} y={1730} k={1.2} {...GERANT} mainG={[-100, -300]} mainD={[86 + 196 * p, -462 - 60 * p + vibre * 0.4]} doigtD tete={{ ...teteG, expr: 'las', regard: [-0.5, 0], parle: t > 0.9 && t < 2.1 }} />
  <Perso id="touriste" t={t} x={930 - 40 * res(t, 0.2)} y={1870} k={1} miroir haut="#FFD166" motif={C.saumon} bas={C.turquoise} peau="#F2B79A" chaussettes ventre={16} mainG={[-110, -270]} mainD={[126, -390]} tete={{ coupe: 'chauve', cheveux: '#b9a48d', expr: 'etonne', regard: [0.8, 0], lunettes: false }} devant={<g transform="translate(150 -404)"><rect x="-34" y="-62" width="76" height="66" rx="10" fill="#fff" /><ellipse cx="4" cy="-62" rx="38" ry="15" fill="#f1ece2" /><ellipse cx="4" cy="-62" rx="13" ry="5" fill="#b9a48d" /><path d="M42 -58V40l-12 -8l-12 8V4" fill="#fff" stroke="#e3dccd" strokeWidth="3" /></g>} />
  <Bulle t={t} d={0.55} x={760} y={760} w={500} texte="Les sanitaires ?" r={3} />
</Scene>; };

const Voisins = ({ t }) => <Scene fond="#f4b58a">
  <defs><linearGradient id="soir" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b3566" /><stop offset=".55" stopColor="#E8806A" /><stop offset="1" stopColor="#ffd49a" /></linearGradient></defs>
  <rect width="1080" height="1920" fill="url(#soir)" /><path d="M0 1330Q300 1240 560 1310T1080 1270V1920H0Z" fill="#3f6b52" /><path d="M0 1560H1080V1920H0Z" fill="#355c46" />
  <Caravane x={210} y={1480} k={0.86} lueur /><Caravane x={880} y={1480} k={0.86} c={C.lime} miroir lueur />
  <Guirlande y={860} t={t} fleche={50} />
  <g>{[0, 1, 2, 3, 4].map(i => <ellipse key={i} cx={540} cy={1330 + i * 110} rx={64 + (i % 2) * 10} ry="86" fill={i % 2 ? '#2b5140' : '#316049'} />)}</g>
  <Perso id="papa" t={t} x={250} y={1790} k={1.02} haut="#4f86c6" motif="#cfe3f7" peau="#F0C09A" mainG={[-70, -330]} mainD={[84, -330]} tete={{ coupe: 'casquette', couvre: C.saumon, expr: 'las', regard: [-0.9, 0] }} />
  <Perso id="enfanta" t={t} x={400} y={1840} k={0.62} haut={C.lime} bas={C.saumon} peau="#F0C09A" tete={{ cheveux: '#a5602f', expr: 'inquiet', regard: [t > 1.5 ? 0.9 : -0.6, 0] }} />
  <Perso id="mamanb" t={t} x={840} y={1790} k={1.02} haut={C.saumon} bas="#23423A" peau="#8d5a3b" mainG={[-84, -330]} mainD={[70, -330]} tete={{ coupe: 'long', cheveux: '#1d1310', expr: 'las', regard: [0.9, 0] }} />
  <Perso id="enfantbb" t={t} x={680} y={1840} k={0.62} haut={C.turquoise} bas="#5d3a80" peau="#8d5a3b" tete={{ cheveux: '#1d1310', expr: 'inquiet', regard: [t > 1.5 ? -0.9 : 0.6, 0] }} />
  {[0, 1, 2].map(i => <circle key={i} cx={470 + i * 70} cy={1130 + Math.sin(t * 7 - i) * 10} r={22 * res(t, 0.8 + i * 0.25)} fill={C.creme} />)}
</Scene>;

const Rond = ({ x, y, t, d }) => { const p = res(t, d, { damping: 9 }), o = ((t - d) * 1.3) % 1; return t < d ? null : <g transform={`translate(${x} ${y})`} fill="none" stroke={C.lime}><circle r={26 * p} strokeWidth="6" /><circle r={26 + o * 34} strokeWidth="4" opacity={1 - o} /></g>; };

export const Horoscope = () => {
  const s = useCurrentFrame() / 30, S = id => T[id][0] - 0.08;
  const ordre = Object.keys(T), id = [...ordre].reverse().find(k => s >= S(k)) || 'accroche';
  const t = id === 'accroche' ? s : id === 'question' ? s - S('offre') : s - S(id), parle = s < T[id][1] && s > T[id][0];
  const tomb = t < 0.0 ? 0 : 1;
  return <AbsoluteFill style={{ background: C.foret, overflow: 'hidden' }}>
    <Audio src={staticFile('gerants/horoscope.m4a')} />
    {id === 'accroche' ? <AbsoluteFill><Scene><Nuit t={t} /><Voyante t={t} parle={parle} boule={t > 1.2 ? '2027' : null} /></Scene>
      <Titre t={t} top={190} lignes={[{ t: 'Gérant de camping ?', s: 90 }, { t: 'Ton horoscope', s: 126, c: C.lime }, { t: '2027', s: 190, c: C.creme, fond: C.saumon, r: -3 }]} /></AbsoluteFill> : null}
    {id === 'p1' ? <AbsoluteFill><Piscine t={t} /><Signe t={t} n={1} signe="♓" nom="Poissons" sombre /><Titre t={t} top={300} taille={82} lignes={[{ t: 'On va te demander', c: C.encre, d: 0.1 }, { t: 'l’heure de la piscine.', c: C.encre, d: 0.2 }, { t: 'Encore.', c: '#fff', fond: C.saumon, d: 1.9, r: -3 }]} /><Balayage t={t} c={C.lime} /></AbsoluteFill> : null}
    {id === 'a1' ? <AbsoluteFill style={{ background: C.creme }}><Titre t={t} top={230} lignes={[{ t: 'C’est dans', c: C.foret, d: 0 }, { t: 'les infos pratiques.', c: C.saumon, d: 0.1 }]} /><Telephone t={t} src="infos" y={560} voile={0.45 * res(t, 0.3)} /><Loupe t={t} src="infos" zone={[13, 156, 364, 68]} top={860} /><Loupe t={t} d={0.6} src="infos" zone={[13, 381, 364, 68]} top={1080} /><Balayage t={t} c={C.saumon} /></AbsoluteFill> : null}
    {id === 'p2' ? <AbsoluteFill><Pluie t={t} /><Signe t={t} n={2} signe="♒" nom="Verseau" /><Titre t={t} top={300} taille={84} lignes={[{ t: 'Ton affiche d’animations', s: 78, d: 0.1 }, { t: 'va prendre l’eau.', c: C.turquoise, s: 104, d: 0.9 }]} /><Balayage t={t} c={C.turquoise} /></AbsoluteFill> : null}
    {id === 'a2' ? <AbsoluteFill style={{ background: C.turquoise }}><Titre t={t} top={230} lignes={[{ t: 'L’agenda, lui,', c: C.foret, d: 0 }, { t: 'reste au sec.', c: C.foret, s: 116, d: 0.35 }]} /><Telephone t={t} src="agenda" y={580} voile={0.5 * res(t, 0.4)} /><Loupe t={t} d={0.45} src="agenda" zone={[13, 161, 364, 113]} top={880} /><Etiquette t={t} d={0.85} top={1220} texte="Inscription en 1 geste" fond={C.saumon} c="#fff" /><Balayage t={t} c={C.lime} /></AbsoluteFill> : null}
    {id === 'p3' ? <AbsoluteFill><Sanitaires t={t} /><Signe t={t} n={3} signe="♐" nom="Sagittaire" sombre /><Titre t={t} top={300} taille={80} lignes={[{ t: 'Tu vas montrer', c: C.encre, d: 0.1 }, { t: 'les sanitaires du doigt.', c: C.encre, d: 0.25 }, { t: 'Tout l’été.', c: '#fff', fond: C.saumon, d: 1.7, r: 3 }]} /><Balayage t={t} c={C.saumon} /></AbsoluteFill> : null}
    {id === 'a3' ? <AbsoluteFill style={{ background: C.saumon }}><Titre t={t} top={230} lignes={[{ t: 'La carte', c: '#fff', s: 120, d: 0 }, { t: 'le fait pour toi.', c: '#fff', d: 0.15 }]} /><Telephone t={t} src="carte" y={560} w={760}><Rond x={92} y={365} t={t} d={0.5} /><Rond x={353} y={341} t={t} d={0.7} /></Telephone><Loupe t={t} d={0.35} src="carte" zone={[2, 5, 112, 33]} top={600} w={520} gauche={120} r={60} tourne={-4} /><Balayage t={t} c={C.turquoise} /></AbsoluteFill> : null}
    {id === 'p4' ? <AbsoluteFill><Voisins t={t} /><Signe t={t} n={4} signe="♊" nom="Gémeaux" /><Titre t={t} top={300} taille={88} lignes={[{ t: 'Deux familles voisines', s: 84, d: 0.1 }, { t: 'vont s’ignorer.', s: 108, d: 0.9 }]} /><Balayage t={t} c={C.lime} /></AbsoluteFill> : null}
    {id === 'a4' ? <AbsoluteFill style={{ background: C.foret }}><Titre t={t} top={230} lignes={[{ t: 'Sauf dans', d: 0 }, { t: 'le même groupe.', c: C.lime, s: 108, d: 0.15 }]} /><Telephone t={t} src="groupes" y={560} voile={0.45 * res(t, 0.3)} /><Loupe t={t} src="groupes" zone={[13, 310, 364, 72]} top={840} /><Loupe t={t} d={0.7} src="chat" zone={[119, 219, 255, 52]} top={1110} w={820} tourne={3} /><Balayage t={t} c={C.saumon} /></AbsoluteFill> : null}
    {id === 'offre' || id === 'question' ? <AbsoluteFill><Scene><Nuit t={t} /><Voyante t={t} parle={parle} expr="etonne" boule="2027" guirlande={t < 0.95} y={t < 0.95 ? 0 : res(t, 0.95) * 570} /></Scene>{t < 0.95 ? <Titre t={t} top={260} lignes={[{ t: 'Je vois…', s: 170, c: C.lime, d: 0.05 }]} /> : <Fin t={t - 0.95} tq={S('question') - S('offre') - 0.95} question="Et toi, t’es quel signe ?" />}</AbsoluteFill> : null}
  </AbsoluteFill>;
};
