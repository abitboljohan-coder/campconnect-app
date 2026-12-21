// CampConnect : un panneau de sentier tient l'échéance Google Play, les lignes tiennent les chiffres du jour.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const daysUntil = (when, now, zone) => dayOf(when, zone) - dayOf(now, zone);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const P = (light, dark) => ({ light, dark });
const { t, second, root, well } = system({ ground: P("#930660", "#61073F"), well: P("#79014E", "#49022E"), ink: P("#FFFFFF", "#FFFFFF"), gray: P("#FFFFFFC7", "#FFFFFFB8"), accent: P("#FED2A0", "#FED2A0"), muted: P("#FFFFFFBF", "#FFFFFF9E") });
const SIGN = "#FED2A0", SIGN_INK = "#4A0230", SIGN_SOFT = "#4A0230C7";

const PLAY_DEADLINE = "2027-01-18";   // suppression annoncée du compte Google Play
const WAIT = DAY, OLD = 2 * WAIT + 3600000;
const LEFT = { textAlign: "leading", maxWidth: "infinity", frameAlign: "leading" };
const KEYS = ["clients", "attente", "envoyes", "relances", "prospects", "vacanciers", "vacanciers7j", "gerants", "vues7j", "visiteurs7j"];
const num = (v, loc) => (typeof v === "number" && isFinite(v) ? new Intl.NumberFormat(loc).format(v) : "–");

// Le panneau de sentier : une flèche qui pointe vers l'échéance.
const deadline = ctx => {
  const d = daysUntil(PLAY_DEADLINE, ctx.now, ctx.timeZone);
  if (d > 0) return { value: "J-" + d, note: "avant suppression", late: false };
  if (d === 0) return { value: "Aujourd'hui", note: "dernier jour", late: true };
  return { value: "Passée", note: "échéance du 18 janv.", late: true };
};
const sign = (ctx, w, h, big, note) => {
  const dl = deadline(ctx), tip = Math.round(h * 0.26), a = tip / w;
  return ZStack({ align: "leading", width: w, height: h },
    Path({ d: [["M", 0, 0], ["L", 1 - a, 0], ["L", 1, 0.5], ["L", 1 - a, 1], ["L", 0, 1], ["Z"]], fill: SIGN, width: w, height: h }),
    VStack({ align: "leading", spacing: 2, padding: { leading: 16, trailing: tip + 4 }, width: w, frameAlign: "leading" },
      t(w < 140 ? "Play" : "Google Play", 15, "semibold", { color: SIGN_SOFT }),
      t(dl.value, dl.value.length > 6 ? 20 : big, "bold", { color: SIGN_INK, accentable: true, minScale: 0.8 }),
      note ? t(note === "short" && !dl.late ? "suppression" : dl.note, 15, "regular", { color: SIGN_SOFT, minScale: 0.9 }) : null));
};

const STUDIO = "https://claude.ai/artifact/3qsddDURA2v6WAxdafFNQa";
// Le bouton qui ouvre le studio vidéo : 1 appui = 1 nouvelle pub.
const videoBtn = (w, h, mode) => Link(STUDIO, (mode === "haut" ? VStack : HStack)({ spacing: 6, width: w, height: h, background: "#FFFFFF", cornerRadius: "concentric" },
  Icon("video-camera", { font: 17, weight: "bold", color: SIGN_INK, label: mode === "long" ? null : "Nouvelle vidéo" }),
  Text(mode === "long" ? "Nouvelle vidéo" : "Vidéo", { font: 15, weight: "semibold", color: SIGN_INK, lineLimit: 1 })));

const rowsOf = (s, loc) => [
  { label: "Campings clients", short: "Clients", value: num(s.clients, loc), hot: true },
  { label: "Mails à envoyer", short: "À envoyer", value: num(s.attente, loc) },
  { label: "Mails envoyés", short: "Envoyés", value: num(s.envoyes, loc) },
  { label: "Vues réseaux (7 j)", short: "Vues 7 j", value: num(s.vues7j, loc) },
  { label: "Visiteurs du site (7 j)", short: "Site 7 j", value: num(s.visiteurs7j, loc) },
  { label: "Vacanciers inscrits", short: "Vacanciers", value: num(s.vacanciers, loc), note: typeof s.vacanciers7j === "number" ? "+" + num(s.vacanciers7j, loc) + " en 7 j" : "" },
  { label: "Gérants inscrits", short: "Gérants", value: num(s.gerants, loc) },
];
const row = (r, h, z, short) => HStack({ spacing: 8, height: h, maxWidth: "infinity" },
  second(short ? r.short : r.note ? r.short + " · " + r.note : r.label, z, { layoutPriority: 1 }),
  Spacer({ minLength: 4 }),
  t(r.value, z, "semibold", { color: r.hot ? SIGN : undefined, monospacedDigit: true }));

widget = {
  layout: 2,
  initialState: { at: 0, clients: null, attente: null, envoyes: null, relances: null, prospects: null, vacanciers: null, vacanciers7j: null, gerants: null, vues7j: null, visiteurs7j: null },
  refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN;
    ctx.state.at = isNaN(at) ? 0 : at;
    for (const k of KEYS) ctx.state[k] = d && typeof d[k] === "number" && isFinite(d[k]) ? d[k] : null;
  },
  timeline(ctx) { return [...midnights(ctx.now), ...(ctx.state.at ? [{ at: ctx.state.at + Math.max(OLD, DAY), state: {} }] : [])]; },
  render(ctx) {
    const f = ctx.family, s = ctx.state, loc = ctx.locale, W = ctx.width - 40, H = ctx.height - 40;
    const old = s.at > 0 && ctx.now - s.at >= OLD;
    const meta = z => old
      ? HStack({ spacing: 4, height: z * 1.2, ...LEFT }, Icon("clock", { font: z, color: { light: "#FFFFFFC7", dark: "#FFFFFFB8" }, label: "Chiffres anciens" }), Text({ date: s.at, style: "relative", font: z, color: { light: "#FFFFFFC7", dark: "#FFFFFFB8" }, lineLimit: 1 }))
      : second(s.at ? "Chiffres du " + formatOf(loc, { day: "numeric", month: "short", timeZone: ctx.timeZone }).format(new Date(s.at)) : "Chiffres demain", z, { ...LEFT, height: z * 1.2 });
    const rows = rowsOf(s, loc);
    const base = { ...root, align: "leading", spacing: 0 };

    if (f === "small") {
      return VStack(base, sign(ctx, W, 62, 28, null), Spacer({ minLength: 4 }),
        old ? meta(13) : Spacer({ minLength: 16, maxHeight: 16 }), Spacer({ minLength: 4 }), videoBtn(W, 36, "court"));
    }
    if (f === "medium") {
      const rh = (H - 16 - 4) / 3;
      return HStack({ ...base, spacing: 16 }, VStack({ spacing: 8, width: 170 }, sign(ctx, 170, H - 48, 28, null), videoBtn(170, 40, "long")),
        VStack({ spacing: 0, maxWidth: "infinity", maxHeight: "infinity" }, meta(13), Spacer({ minLength: 4 }), [rows[0], rows[1], rows[3]].map(r => row(r, rh, 13, true))));
    }
    if (f === "extraWide") {
      const left = VStack({ spacing: 12, width: (W - 32) / 2, maxHeight: "infinity", align: "leading" }, HStack({ spacing: 12, height: 96 }, sign(ctx, (W - 32) / 2 - 100, 96, 34, "long"), videoBtn(88, 96, "haut")), meta(15), funnel(s, loc, (W - 32) / 2));
      const right = VStack({ spacing: 0, width: (W - 32) / 2, maxHeight: "infinity" }, rows.map(r => row(r, H / 7, 15, false)));
      return HStack({ ...base, spacing: 32 }, left, right);
    }
    const xl = f === "extraLarge", rh = xl ? 29 : (H - 100 - 16 - 18 - 8) / 7;
    return VStack(base, HStack({ spacing: 12, height: 100 }, sign(ctx, W - 100, 100, 34, "long"), videoBtn(88, 100, "haut")), Spacer({ minLength: 12, maxHeight: 16 }), meta(15), Spacer({ minLength: 4, maxHeight: 8 }),
      rows.map(r => row(r, rh, 15, false)),
      xl ? Spacer({ minLength: 16 }) : null, xl ? funnel(s, loc, W) : null);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => VStack({ spacing: 0 }, Text("Play", { font: 13, color: "secondary" }), Text(deadline(ctx).value, { font: 17, weight: "bold", lineLimit: 1, minScale: 0.6 })),
    rectangular: ctx => VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("CampConnect", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(num(ctx.state.clients, ctx.locale) + " client · " + num(ctx.state.attente, ctx.locale) + " à envoyer", { font: 15, lineLimit: 1, minScale: 0.6 }),
      Text("Google Play " + deadline(ctx).value, { font: 15, lineLimit: 1, minScale: 0.6 })),
    inline: ctx => Text("Google Play " + deadline(ctx).value),
  },
};

// Le parcours d'un prospect, en barres sur 1 base : du CRM au client.
function funnel(s, loc, w) {
  const steps = [["Prospects", s.prospects], ["Contactés", (s.envoyes ?? 0) + (s.relances ?? 0)], ["Relancés", s.relances], ["Clients", s.clients]];
  const top = Math.max(1, s.prospects || 0);
  return VStack({ spacing: 6, align: "leading", width: w },
    t("Du prospect au client", 15, "semibold", LEFT),
    steps.map(([name, v], i) => VStack({ spacing: 4, align: "leading", width: w },
      HStack({ width: w }, second(name, 13), Spacer(), t(num(v, loc), 13, "semibold", { monospacedDigit: true })),
      ZStack({ align: "leading", width: w, height: 10 },
        Capsule({ fill: { color: "#FFFFFF", opacity: 0.18 }, width: w, height: 10 }),
        Capsule({ fill: i === 3 ? SIGN : "#FFFFFF", width: Math.max(10, w * Math.min(1, (v || 0) / top)), height: 10, hidden: !v })))));
}
