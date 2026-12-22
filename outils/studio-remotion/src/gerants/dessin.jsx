// Personnages et décors dessinés (SVG) : réutilisables d'une vidéo à l'autre. Tout dépend de t (secondes).
import React from 'react';
export const C = { foret: '#23423A', creme: '#F4EFE6', saumon: '#E8604F', lime: '#C6F36B', turquoise: '#5EE7C7', encre: '#14251F' };
const sombre = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

// Tête, centrée en (0,0), rayon ~62. coupe : court | long | chauve | bob | casquette | turban
export const Tete = ({ id, t = 0, peau = '#EDB48C', cheveux = '#4A2E1F', coupe = 'court', expr = 'content', parle = false, regard = [0, 0], moustache, lunettes, cils, couvre = C.saumon, dort, tourne = 0 }) => {
  const omb = sombre(peau, 0.82), trait = sombre(peau, 0.5);
  const cligne = dort || ((t + id.length * 0.37) % 2.9 < 0.12 ? 0.08 : 1);
  const bouche = parle ? 5 + 9 * Math.abs(Math.sin(t * 17) * Math.sin(t * 7.3 + 1)) : 0;
  const s = { content: [0, 0], las: [7, 8], etonne: [-12, -12], fache: [12, 3], inquiet: [-8, -4] }[expr];
  const ouv = expr === 'las' ? 0.6 : expr === 'etonne' ? 1.2 : 1;
  return (
    <g>
      <defs><radialGradient id={'p' + id} cx=".38" cy=".32" r=".85"><stop offset="0" stopColor={sombre(peau, 1.08)} /><stop offset=".6" stopColor={peau} /><stop offset="1" stopColor={omb} /></radialGradient>
        <linearGradient id={'h' + id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={sombre(cheveux, 1.45)} /><stop offset="1" stopColor={sombre(cheveux, 0.8)} /></linearGradient></defs>
      {coupe === 'long' ? <g fill={`url(#h${id})`}><path d="M-40 -60C-84 -40 -84 60 -92 104C-84 126 -52 128 -38 108C-46 70 -50 20 -40 -60Z" /><path d="M40 -60C84 -40 84 60 92 104C84 126 52 128 38 108C46 70 50 20 40 -60Z" /></g> : null}
      <ellipse cx="-61" cy="6" rx="12" ry="17" fill={omb} /><ellipse cx="61" cy="6" rx="12" ry="17" fill={omb} />
      <path d="M-60 -22C-60 -92 60 -92 60 -22C60 24 48 66 0 78C-48 66 -60 24 -60 -22Z" fill={`url(#p${id})`} />
      <path d="M60 -22C60 24 48 66 0 78C34 50 44 10 40 -60C54 -50 60 -38 60 -22Z" fill={omb} opacity=".45" />
      <g transform={`translate(${tourne * 15} 0)`}>
      <ellipse cx="-34" cy="30" rx="14" ry="9" fill="#E8604F" opacity=".25" /><ellipse cx="34" cy="30" rx="14" ry="9" fill="#E8604F" opacity=".25" />
      {[-1, 1].map(c => <g key={c}>
        <ellipse cx={c * 24} cy="2" rx="14" ry={16 * ouv * cligne} fill="#fff" />
        {cligne > 0.5 ? <g><circle cx={c * 24 + regard[0] * 6} cy={3 + regard[1] * 6} r="8.5" fill="#3B2A20" /><circle cx={c * 24 + regard[0] * 6 - 3} cy={regard[1] * 6} r="3" fill="#fff" /></g> : null}
        <path d={`M${c * 24 - 15} ${2 - 14 * ouv * cligne}Q${c * 24} ${-8 - 14 * ouv * cligne} ${c * 24 + 15} ${2 - 14 * ouv * cligne}`} stroke={trait} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d={`M${c * 10} ${-26 + s[0]}Q${c * 26} ${-36} ${c * 41} ${-25 + s[1]}`} stroke={coupe === 'chauve' ? '#6b4a35' : sombre(cheveux, 0.9)} strokeWidth="8" fill="none" strokeLinecap="round" />
      </g>)}
      <path d="M-3 4C-10 20 -12 28 -2 30C4 31 9 29 11 25" stroke={trait} strokeWidth="4" fill="none" strokeLinecap="round" opacity=".75" />
      {parle ? <g><ellipse cx="0" cy="49" rx="17" ry={bouche} fill="#6b1f22" stroke={cils ? '#C23A4A' : 'none'} strokeWidth="7" /><ellipse cx="0" cy={49 + bouche * 0.5} rx="10" ry={bouche * 0.4} fill="#E8604F" /></g>
        : expr === 'content' ? <path d="M-21 42Q0 66 21 42Q0 50 -21 42Z" fill="#fff" stroke={trait} strokeWidth="3.5" strokeLinejoin="round" />
        : expr === 'etonne' ? <ellipse cx="0" cy="50" rx="10" ry="13" fill="#6b1f22" />
        : <path d={expr === 'las' ? 'M-16 52Q0 46 16 52' : 'M-17 55Q0 41 17 55'} stroke={trait} strokeWidth="5" fill="none" strokeLinecap="round" />}
      {cils ? [-1, 1].map(c => <g key={c}><path d={`M${c * 36} ${-8 * cligne}L${c * 50} ${-18 * cligne}M${c * 39} -1L${c * 53} -5`} stroke={trait} strokeWidth="4.5" strokeLinecap="round" /><path d={`M${c * 24 - 14} ${-12 * cligne}Q${c * 24} -30 ${c * 24 + 14} ${-12 * cligne}Z`} fill={C.turquoise} opacity=".55" /></g>) : null}
      {moustache ? <path d="M0 34C-12 30 -28 36 -34 46C-18 48 -6 46 0 40C6 46 18 48 34 46C28 36 12 30 0 34Z" fill={`url(#h${id})`} /> : null}
      </g>
      {coupe === 'chignon' ? <g fill={`url(#h${id})`}><circle cx="0" cy="-112" r="34" /><path d="M-66 2C-80 -76 -40 -104 0 -102C40 -104 80 -76 66 2C60 -34 40 -56 0 -58C-40 -56 -60 -34 -66 2Z" /></g> : null}
      {coupe === 'bonnet' ? <g><path d="M-66 -14C-72 -112 72 -112 66 -14C40 -34 -40 -34 -66 -14Z" fill={couvre} /><path d="M20 -86C52 -78 68 -50 66 -14L44 -24C48 -50 40 -72 20 -86Z" fill={sombre(couvre, 0.82)} /></g> : null}
      {coupe === 'court' ? <path d="M-65 -8C-74 -78 -34 -106 8 -100C54 -98 72 -60 65 -8C58 -28 54 -44 40 -52C14 -44 -22 -46 -44 -56C-56 -42 -60 -26 -65 -8Z" fill={`url(#h${id})`} /> : null}
      {coupe === 'long' ? <path d="M-68 14C-80 -80 -34 -108 4 -102C50 -104 78 -70 68 14C60 -26 44 -48 14 -58C-18 -48 -54 -34 -68 14Z" fill={`url(#h${id})`} /> : null}
      {coupe === 'chauve' ? <path d="M-64 -4C-70 -24 -66 -40 -58 -50C-56 -32 -58 -18 -64 -4ZM64 -4C70 -24 66 -40 58 -50C56 -32 58 -18 64 -4Z" fill={`url(#h${id})`} /> : null}
      {coupe === 'bob' ? <g><path d="M-60 -44C-58 -112 58 -112 60 -44Z" fill={couvre} /><path d="M20 -92C46 -84 58 -66 60 -44L34 -44Z" fill={sombre(couvre, 0.8)} /><path d="M-90 -34C-60 -58 60 -58 90 -34C60 -24 -60 -24 -90 -34Z" fill={sombre(couvre, 0.9)} /></g> : null}
      {coupe === 'casquette' ? <g><path d="M-64 -36C-62 -112 62 -112 64 -36Z" fill={couvre} /><path d="M22 -92C50 -82 62 -62 64 -36L38 -36Z" fill={sombre(couvre, 0.8)} /><path d="M-66 -40C-20 -56 40 -54 104 -26C60 -28 0 -30 -66 -32Z" fill={sombre(couvre, 0.72)} /></g> : null}
      {coupe === 'turban' ? <g>
        <path d="M-72 -24C-92 -96 -40 -150 0 -146C44 -150 92 -96 72 -24C40 -52 -40 -52 -72 -24Z" fill={couvre} />
        <path d="M-72 -24C-60 -80 -10 -110 60 -112C86 -88 82 -54 72 -24C56 -40 30 -48 0 -48C-30 -48 -56 -40 -72 -24Z" fill={sombre(couvre, 0.86)} />
        <path d="M-66 -46C-40 -92 10 -122 52 -122M-40 -56C-14 -86 30 -104 74 -92M-2 -54C22 -72 48 -78 78 -66" stroke={sombre(couvre, 0.68)} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M0 -146C-14 -186 16 -206 34 -196C18 -186 14 -166 12 -146Z" fill={C.turquoise} />
        <circle cx="0" cy="-70" r="17" fill={C.lime} stroke="#F4EFE6" strokeWidth="5" /><circle cx="-5" cy="-75" r="5" fill="#fff" opacity=".8" /></g> : null}
      {lunettes ? <g fill="#1b2a2a" stroke="#0e1716" strokeWidth="3"><rect x="-44" y="-14" width="38" height="28" rx="11" /><rect x="6" y="-14" width="38" height="28" rx="11" /><path d="M-6 -4H6" strokeWidth="6" /><path d="M-38 -8L-22 -8L-34 8Z" fill="#fff" opacity=".25" stroke="none" /><path d="M12 -8L28 -8L16 8Z" fill="#fff" opacity=".25" stroke="none" /></g> : null}
    </g>
  );
};

// Bras en deux segments vers une main donnée ; plie du côté « sens ».
const coude = (e, m, l, sens) => { const dx = m[0] - e[0], dy = m[1] - e[1], d = Math.min(Math.hypot(dx, dy), l * 1.99) || 1, h = Math.sqrt(l * l - d * d / 4) * sens; return [e[0] + dx / 2 - dy / d * h, e[1] + dy / 2 + dx / d * h]; };
export const Bras = ({ e, m, sens = 1, peau, manche, l = 108, doigt }) => {
  const c = coude(e, m, l, sens), a = Math.atan2(m[1] - c[1], m[0] - c[0]) * 180 / Math.PI, mi = [e[0] + (c[0] - e[0]) * 0.62, e[1] + (c[1] - e[1]) * 0.62];
  return <g strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={`M${e}L${c}L${m}`} stroke={sombre(peau, 0.82)} strokeWidth="35" /><path d={`M${e[0] - 3} ${e[1] - 3}L${c[0] - 3} ${c[1] - 3}L${m[0] - 3} ${m[1] - 3}`} stroke={peau} strokeWidth="27" />
    <path d={`M${e}L${mi}`} stroke={sombre(manche, 0.85)} strokeWidth="50" /><path d={`M${e[0] - 3} ${e[1] - 2}L${mi[0] - 3} ${mi[1] - 2}`} stroke={manche} strokeWidth="42" />
    <g transform={`translate(${m}) rotate(${a})`} fill={peau} stroke="none"><ellipse cx="10" rx="24" ry="19" /><path d="M2 -14Q14 -30 22 -22Q22 -14 14 -8Z" />{doigt ? <rect x="20" y="-15" width="42" height="13" rx="6.5" /> : <path d="M22 -8H36M23 1H38M21 9H34" stroke={peau} strokeWidth="11" strokeLinecap="round" />}<path d="M20 -3H32M20 6H31" stroke={sombre(peau, 0.7)} strokeWidth="2.5" /></g>
  </g>;
};

// Personnage debout, pieds en (0,0), ~690 de haut.
export const Perso = ({ id, t = 0, x = 0, y = 0, k = 1, miroir, haut = C.saumon, bas = '#3C5A72', peau = '#EDB48C', mainG = [-120, -290], mainD = [120, -290], sensG = 1, sensD = -1, doigtD, doigtG, ventre = 0, chaussettes, badge, motif, tete = {}, penche = 0, devant, jambes = true, marche, assis, enfant, nu }) => {
  const r = Math.sin(t * 2.4 + id.length) * 3, omb = sombre(haut, 0.8);
  return (
    <g transform={`translate(${x} ${y}) scale(${miroir ? -k : k} ${k})`}>
      {assis ? <g>{[-1, 1].map(c => <g key={c}><path d={`M${c * 56} -150L${c * 60} -22`} stroke={sombre(peau, c > 0 ? 0.84 : 0.97)} strokeWidth="38" strokeLinecap="round" /><path d={`M${c * 60 - 30} 0C${c * 60 - 32} -32 ${c * 60 + 22} -36 ${c * 60 + 34} -10L${c * 60 + 34} 0Z`} fill="#5a3b28" /><path d={`M${c * 10} -222Q${c * 100} -232 ${c * 92} -150Q${c * 56} -126 ${c * 20} -150Z`} fill={c > 0 ? sombre(bas, 0.86) : bas} /></g>)}</g> : jambes ? <g><ellipse cx="0" cy="4" rx="120" ry="18" fill="#0b1a15" opacity=".25" />
        {[-1, 1].map(c => <g key={c} transform={marche === undefined ? undefined : `rotate(${Math.sin(marche + (c > 0 ? Math.PI : 0)) * 20} ${c * 38} -200)`}>
          <path d={`M${c * 38} -190L${c * 42} -22`} stroke={sombre(peau, c > 0 ? 0.84 : 0.97)} strokeWidth="40" strokeLinecap="round" />
          {chaussettes ? <path d={`M${c * 41} -84L${c * 42} -26`} stroke="#F4EFE6" strokeWidth="43" strokeLinecap="butt" /> : null}
          <path d={`M${c * 42 - 30} 0C${c * 42 - 32} -32 ${c * 42 + 22} -36 ${c * 42 + 34} -10L${c * 42 + 34} 0Z`} fill={chaussettes ? '#F4EFE6' : peau} />
          <path d={`M${c * 42 - 34} 2H${c * 42 + 38}V-8H${c * 42 - 34}Z`} fill="#5a3b28" /><path d={`M${c * 42 - 14} -8Q${c * 42} -40 ${c * 42 + 22} -8`} stroke="#5a3b28" strokeWidth="11" fill="none" />
        </g>)}
        <path d="M-78 -300H78L84 -150Q44 -136 6 -152L0 -220L-6 -152Q-44 -136 -84 -150Z" fill={bas} /><path d="M20 -300H78L84 -150Q60 -140 40 -144Z" fill={sombre(bas, 0.78)} opacity=".7" /></g> : null}
      <g transform={`rotate(${penche} 0 -290) translate(0 ${r * 0.6 + (assis ? 84 : 0)})`}>
        <path d={`M-30 -505C-84 -500 -102 -474 -98 -440L${-84 - ventre} -330L-82 -276Q0 -258 82 -276L${84 + ventre} -330L98 -440C102 -474 84 -500 30 -505Z`} fill={haut} />
        {motif ? <g fill={motif} opacity=".8">{[[-60, -440], [10, -410], [60, -450], [-40, -360], [44, -345], [-8, -310], [-66, -300], [70, -300]].map(([a, b], i) => <path key={i} d={`M${a} ${b - 14}Q${a + 14} ${b} ${a} ${b + 14}Q${a - 14} ${b} ${a} ${b - 14}M${a - 14} ${b}Q${a} ${b + 12} ${a + 14} ${b}Q${a} ${b - 12} ${a - 14} ${b}`} />)}</g> : null}
        <path d={`M44 -503C84 -498 102 -474 98 -440L${84 + ventre} -330L82 -276Q50 -266 30 -264Q66 -380 44 -503Z`} fill={omb} opacity=".55" />
        <path d="M-26 -540V-500Q0 -472 26 -500V-540Z" fill={sombre(peau, 0.84)} />{nu ? null : <path d="M-34 -508L0 -470L34 -508L46 -498L16 -452L0 -470L-16 -452L-46 -498Z" fill={sombre(haut, 1.18)} />}
        {badge ? <g><rect x="28" y="-420" width="52" height="30" rx="7" fill="#F4EFE6" /><path d="M36 -410H70M36 -400H60" stroke={C.foret} strokeWidth="4" /></g> : null}
        <g transform={`translate(0 -590) rotate(${Math.sin(t * 1.9 + id.length * 2) * 2.5})`}><g transform={enfant ? 'translate(0 -14) scale(1.34)' : undefined}><Tete id={id} t={t} peau={peau} {...tete} /></g></g>
        <Bras e={[-86, -462]} m={mainG} sens={sensG} peau={peau} manche={haut} doigt={doigtG} />
        <Bras e={[86, -462]} m={mainD} sens={sensD} peau={peau} manche={omb} doigt={doigtD} />
        {devant}
      </g>
    </g>
  );
};

export const Pin = ({ x, y, k = 1, c = '#1B352E' }) => <g transform={`translate(${x} ${y}) scale(${k})`}><rect x="-12" y="-40" width="24" height="44" fill={sombre(c, 0.6)} /><path d="M0 -430L74 -270H42L104 -150H56L128 -30H-128L-56 -150H-104L-42 -270H-74Z" fill={c} /><path d="M0 -430L74 -270H42L104 -150H56L128 -30H20Q40 -230 0 -430Z" fill={sombre(c, 0.78)} /></g>;
export const Tente = ({ x, y, k = 1, c = C.saumon, lueur = 0 }) => <g transform={`translate(${x} ${y}) scale(${k})`}><ellipse cx="0" cy="4" rx="260" ry="16" fill="#0b1a15" opacity=".25" /><path d="M-230 0L-30 -250L60 -250L240 0Z" fill={sombre(c, 0.72)} /><path d="M-230 0L-30 -250L110 0Z" fill={c} /><path d="M-30 -250L-92 0H46Z" fill={lueur ? '#FFE9A8' : sombre(c, 0.42)} /><path d="M-30 -250L-92 0H-60Z" fill={sombre(c, 1.15)} /><path d="M-230 0L-270 14M240 0L276 14" stroke="#F4EFE6" strokeWidth="4" /></g>;
export const Caravane = ({ x, y, k = 1, c = C.turquoise, miroir, lueur }) => <g transform={`translate(${x} ${y}) scale(${miroir ? -k : k} ${k})`}><ellipse cx="0" cy="8" rx="290" ry="18" fill="#0b1a15" opacity=".25" /><path d="M260 -50H340" stroke="#4a5b57" strokeWidth="12" /><path d="M-270 -50V-220Q-262 -316 -160 -322H180Q264 -312 270 -200V-50Z" fill="#F4EFE6" /><path d="M-270 -150H270V-50H-270Z" fill={c} /><path d="M170 -322H180Q264 -312 270 -200V-50H200Q230 -200 170 -322Z" fill="#0b1a15" opacity=".12" /><rect x="-220" y="-276" width="160" height="96" rx="18" fill={lueur ? '#FFE9A8' : '#7fb7c4'} stroke="#cfc8ba" strokeWidth="8" /><path d="M-220 -232Q-180 -232 -172 -276M-60 -232Q-100 -232 -108 -276" stroke={C.saumon} strokeWidth="14" fill="none" /><rect x="10" y="-284" width="104" height="226" rx="12" fill="#e4dccd" stroke="#cfc8ba" strokeWidth="7" /><circle cx="96" cy="-164" r="7" fill="#4a5b57" /><circle cx="-70" cy="-34" r="44" fill="#22302d" /><circle cx="-70" cy="-34" r="19" fill="#b9c2bf" /></g>;
export const Guirlande = ({ y = 0, t = 0, n = 9, fleche = 70 }) => { const f = u => [u * 1080, y + Math.sin(u * Math.PI) * fleche]; return <g><path d={`M0 ${y}Q540 ${y + fleche * 2} 1080 ${y}`} stroke="#0f211c" strokeWidth="5" fill="none" />{Array.from({ length: n }, (_, i) => { const [a, b] = f((i + 0.5) / n), o = 0.6 + 0.4 * Math.sin(t * 5 + i * 2); return <g key={i}><circle cx={a} cy={b + 20} r="34" fill="#FFD98A" opacity={0.2 * o} /><ellipse cx={a} cy={b + 20} rx="12" ry="16" fill={['#FFE9A8', C.lime, '#FFB59E'][i % 3]} opacity={0.6 + 0.4 * o} /></g>; })}</g>; };
export const Etoiles = ({ t = 0, h = 1100, n = 60 }) => <g>{Array.from({ length: n }, (_, i) => { const a = (i * 397) % 1080, b = (i * 613) % h; return <circle key={i} cx={a} cy={b} r={1.6 + (i % 4)} fill="#F4EFE6" opacity={0.35 + 0.5 * Math.abs(Math.sin(t * 1.7 + i))} />; })}</g>;
