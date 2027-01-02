// Sur iPhone, iPad et Mac, l'emoji du système est déjà celui d'Apple : on le garde.
// Ailleurs, son dessin change d'un appareil à l'autre : on montre une image en
// relief, proche du style iOS (Fluent Emoji, licence MIT, public/emoji). Seuls
// les emojis de imageProduit() ont leur image.
const APPLE = /iPhone|iPad|iPod|Macintosh/.test(globalThis.navigator?.userAgent || '')

export default function Emoji({ e, taille, style }) {
  if (APPLE) return <span aria-hidden="true" style={{ fontSize: taille, lineHeight: 1, ...style }}>{e}</span>
  return <img src={`/emoji/${e.codePointAt(0).toString(16)}.webp`} alt="" width={Math.round(taille * 1.2)} height={Math.round(taille * 1.2)}
              draggable={false} style={{ display: 'block', flexShrink: 0, ...style }} />
}
