// PhishSim AI — keynote intro v2 (full rebuild).
// Per-frame SVG -> PNG (rsvg) -> silent scene clips -> concat -> continuous ducked audio -> mux.
// Auto-fit typography (measured, never overflows/overlaps), focus Ken-Burns on real screens,
// animated panels, cinematic grade + grain, music bed ducked under VO.
import { promises as fs } from "node:fs";
import { execFile, execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
let SCRIPT;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LANG = process.env.PSLANG === "en" ? "en" : "tr";
const Lp = (tr, en) => (LANG === "en" ? en : tr);
const ASSETS = path.join(__dirname, "assets");
const WORK = path.join(__dirname, LANG === "en" ? "work2en" : "work2");
const OUTDIR = path.join(__dirname, "out");
const AUDIODIR = path.join(OUTDIR, LANG === "en" ? "audio-en" : "audio");
const FPS = 30, W = 1920, H = 1080, MARGIN = 154, SAFE = W - 2 * MARGIN;

const C = {
  abyss: "#04222A", trench: "#021519", reef: "#0A3640", reefDeep: "#0E4A54",
  glow: "#7CF2D8", glowDim: "#53D8BC", lure: "#FF3D7F", foam: "#F4FCF9",
  kelp: "#A7CCC5", cream: "#F6F1E6", gold: "#C9A24A", amber: "#FFB547", sky: "#8FB8FF", violet: "#9D7BFF",
};
const F = {
  black: "Big Shoulders Display Black", xbold: "Big Shoulders Display ExtraBold", disp: "Big Shoulders Display",
  body: "Geist", bodyMed: "Geist Medium", bodySemi: "Geist SemiBold",
};
const FONT_TTF = {
  "Big Shoulders Display Black": "BigShouldersDisplay-Black.ttf",
  "Big Shoulders Display ExtraBold": "BigShouldersDisplay-ExtraBold.ttf",
  "Big Shoulders Display": "BigShouldersDisplay-Bold.ttf",
  "Geist": "Geist-Regular.ttf", "Geist Medium": "Geist-Medium.ttf", "Geist SemiBold": "Geist-SemiBold.ttf",
};

const run = (cmd, args, env) => new Promise((res, rej) =>
  execFile(cmd, args, { env: env ?? process.env, maxBuffer: 1 << 28 }, (e, so, se) =>
    e ? rej(new Error(`${cmd}: ${se || e.message}`)) : res(so.toString())));
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
const easeInOutCubic = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeInOutQuint = (t) => t < .5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
const easeOutExpo = (t) => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
const win = (ts, start, dur) => clamp((ts - start) / dur);

const _uri = new Map();
async function dataUri(file) {
  if (_uri.has(file)) return _uri.get(file);
  const buf = await fs.readFile(path.join(ASSETS, file));
  const ext = path.extname(file).slice(1).toLowerCase();
  const mime = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : "image/" + ext;
  const u = `data:${mime};base64,${buf.toString("base64")}`; _uri.set(file, u); return u;
}
let GRAIN = "";

// ---- measured auto-fit text ----
const _mw = new Map();
function measureW(text, font, size) {
  const k = font + "|" + size + "|" + text; if (_mw.has(k)) return _mw.get(k);
  const ttf = path.join(ASSETS, "fonts", FONT_TTF[font] || "Geist-Regular.ttf");
  let w;
  try { w = parseInt(execFileSync("convert", ["-background", "none", "-fill", "white", "-font", ttf, "-pointsize", String(size), "label:" + text, "-format", "%w", "info:"], { encoding: "utf8" })) || 0; }
  catch { w = 0; }
  if (!w) w = Math.round(text.length * size * 0.5);
  _mw.set(k, w); return w;
}
function fitSize(text, font, base, maxW) {
  const w = measureW(text, font, base);
  return w <= maxW ? base : Math.max(12, Math.floor(base * maxW / w));
}
// lines: [{text,font,size,fill,hi,hiFill}] ; opts {x|centerX, topY|centerY, align, maxW, lineHeight, start, stagger, dur}
function textBlock(lines, ts, opts = {}) {
  const align = opts.align || "start", maxW = opts.maxW || SAFE, lhF = opts.lineHeight || 1.3;
  const start = opts.start ?? 0.2, stag = opts.stagger ?? 0.12, dur = opts.dur ?? 0.6;
  const L = lines.map((ln) => { const sz = fitSize(ln.text, ln.font, ln.size, maxW); return { ...ln, sz, lh: Math.round(sz * lhF) }; });
  const totalH = L.reduce((a, l) => a + l.lh, 0);
  let y = opts.topY != null ? opts.topY : Math.round(opts.centerY - totalH / 2);
  const top = y; let out = "";
  const tx = align === "middle" ? (opts.centerX ?? W / 2) : opts.x;
  L.forEach((ln, i) => {
    const p = easeOutQuart(win(ts, start + i * stag, dur)), op = p, rise = (1 - easeOutCubic(p)) * 14;
    const baseline = y + Math.round(ln.sz * 0.80);
    const head = Math.round(ln.sz * 0.34); // top headroom so ascenders & Turkish diacritics (Ş İ ğ) are never clipped
    let content; if (ln.hi) { const parts = ln.text.split(ln.hi); content = `${esc(parts[0])}<tspan fill="${ln.hiFill || C.lure}">${esc(ln.hi)}</tspan>${esc(parts.slice(1).join(ln.hi))}`; } else content = esc(ln.text);
    const cid = `tb${top}_${i}_${Math.round(ts * 1000) % 1000}`;
    out += `<clipPath id="${cid}"><rect x="0" y="${y - head}" width="${W}" height="${ln.lh + head}"/></clipPath>`;
    out += `<g clip-path="url(#${cid})"><text x="${tx}" y="${(baseline + rise).toFixed(1)}" text-anchor="${align === "middle" ? "middle" : "start"}" font-family="${ln.font}" font-size="${ln.sz}" fill="${ln.fill || C.foam}" opacity="${op.toFixed(3)}">${content}</text></g>`;
    y += ln.lh;
  });
  return { svg: out, top, bottom: y, height: totalH };
}
function kicker(text, x, y, ts, align = "start") {
  const p = easeOutCubic(win(ts, 0.05, 0.5)); if (p <= 0.01) return "";
  const tx = align === "middle" ? W / 2 : x + 72;
  const bar = align === "middle" ? `<rect x="${W / 2 - 150}" y="${y - 10}" width="30" height="3" fill="${C.lure}"/><rect x="${W / 2 + 120}" y="${y - 10}" width="30" height="3" fill="${C.lure}"/>` : `<rect x="${x}" y="${y - 20}" width="52" height="4" fill="${C.lure}"/>`;
  return `<g opacity="${p.toFixed(3)}">${bar}<text x="${tx}" y="${y}" text-anchor="${align === "middle" ? "middle" : "start"}" font-family="${F.bodySemi}" font-size="24" letter-spacing="5" fill="${C.glow}">${esc(text)}</text></g>`;
}

// ---- background (continuous) + grade ----
function particles(gt) {
  let s = ""; const N = 42;
  for (let i = 0; i < N; i++) {
    const seed = i * 97.13, x0 = (Math.sin(seed) * 0.5 + 0.5) * W, speed = 6 + (i % 5) * 3.5;
    const y = ((((seed * 13.7) % H) - gt * speed) % (H + 120) + (H + 120)) % (H + 120) - 60;
    const drift = Math.sin(gt * 0.33 + seed) * 24, r = 1.0 + (i % 4) * 0.7, tw = 0.5 + 0.5 * Math.sin(gt * 1.2 + seed * 2.1);
    s += `<circle cx="${(x0 + drift).toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${C.glow}" opacity="${(0.26 * tw).toFixed(3)}"/>`;
  }
  return s;
}
function background(gt) {
  const b1x = 420 + Math.sin(gt * 0.16) * 200, b1y = 280 + Math.cos(gt * 0.12) * 150;
  const b2x = 1520 + Math.cos(gt * 0.11) * 220, b2y = 840 + Math.sin(gt * 0.14) * 150;
  const b3x = 980 + Math.sin(gt * 0.09 + 2) * 260, b3y = 540 + Math.cos(gt * 0.1 + 1) * 180;
  return `
<defs>
 <radialGradient id="bgD" cx="0.5" cy="0.4" r="0.9">
  <stop offset="0" stop-color="${C.reef}"/><stop offset="0.5" stop-color="${C.abyss}"/><stop offset="1" stop-color="${C.trench}"/></radialGradient>
 <radialGradient id="bl1" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${C.glow}" stop-opacity="0.15"/><stop offset="1" stop-color="${C.glow}" stop-opacity="0"/></radialGradient>
 <radialGradient id="bl2" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${C.lure}" stop-opacity="0.11"/><stop offset="1" stop-color="${C.lure}" stop-opacity="0"/></radialGradient>
 <radialGradient id="bl3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${C.reefDeep}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.reefDeep}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#bgD)"/>
<circle cx="${b3x.toFixed(0)}" cy="${b3y.toFixed(0)}" r="820" fill="url(#bl3)"/>
<circle cx="${b1x.toFixed(0)}" cy="${b1y.toFixed(0)}" r="640" fill="url(#bl1)"/>
<circle cx="${b2x.toFixed(0)}" cy="${b2y.toFixed(0)}" r="700" fill="url(#bl2)"/>
${particles(gt)}`;
}
function grade(frameIdx) {
  const gx = (frameIdx * 37) % 320, gy = (frameIdx * 53) % 320;
  return `
<defs>
 <radialGradient id="vg" cx="0.5" cy="0.46" r="0.75"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="0.72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></radialGradient>
 <linearGradient id="tl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.glow}" stop-opacity="0.05"/><stop offset="0.25" stop-color="${C.glow}" stop-opacity="0"/><stop offset="1" stop-color="${C.trench}" stop-opacity="0.18"/></linearGradient>
 <pattern id="grain" width="320" height="320" patternUnits="userSpaceOnUse" patternTransform="translate(${gx} ${gy})"><image width="320" height="320" href="${GRAIN}"/></pattern>
</defs>
<rect width="${W}" height="${H}" fill="url(#tl)"/>
<rect width="${W}" height="${H}" fill="url(#vg)"/>
<rect width="${W}" height="${H}" fill="url(#grain)" opacity="0.05"/>`;
}
function envelope(ts, dur) {
  const inT = easeOutCubic(win(ts, 0, 0.7)), outT = 1 - easeInOutCubic(win(ts, dur - 0.65, 0.65));
  return { op: clamp(inT * outT), sc: lerp(1.025, 1.0, inT) * lerp(1.0, 0.99, 1 - outT) };
}
// full-bleed cinematic backdrop with slow parallax Ken-Burns
function bgImage(uri, ts, dur) {
  const p = easeInOutCubic(clamp(ts / dur)), sc = lerp(1.0, 1.08, p), panX = lerp(-16, 16, p), panY = lerp(10, -10, p);
  const bw = 2112, bh = 1188, cx = W / 2, cy = H / 2;
  return `<g transform="translate(${cx} ${cy}) scale(${sc.toFixed(4)}) translate(${(-cx + panX).toFixed(1)} ${(-cy + panY).toFixed(1)})"><image x="${(W - bw) / 2}" y="${(H - bh) / 2}" width="${bw}" height="${bh}" href="${uri}" preserveAspectRatio="xMidYMid slice"/></g><rect width="${W}" height="${H}" fill="#04141a" opacity="0.24"/>`;
}
// legibility scrim keyed to where the text sits
function scrim(kind) {
  const d = "#021016", id = "sc" + kind;
  if (kind === "left") return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${d}" stop-opacity="0.93"/><stop offset="0.42" stop-color="${d}" stop-opacity="0.62"/><stop offset="0.76" stop-color="${d}" stop-opacity="0.06"/><stop offset="1" stop-color="${d}" stop-opacity="0"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
  if (kind === "bottom") return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${d}" stop-opacity="0.5"/><stop offset="0.4" stop-color="${d}" stop-opacity="0.12"/><stop offset="0.72" stop-color="${d}" stop-opacity="0.55"/><stop offset="1" stop-color="${d}" stop-opacity="0.94"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
  if (kind === "right") return `<defs><linearGradient id="${id}" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${d}" stop-opacity="0.9"/><stop offset="0.42" stop-color="${d}" stop-opacity="0.58"/><stop offset="0.78" stop-color="${d}" stop-opacity="0.05"/><stop offset="1" stop-color="${d}" stop-opacity="0"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
  if (kind === "center") return `<defs><radialGradient id="${id}" cx="0.5" cy="0.47" r="0.72"><stop offset="0" stop-color="${d}" stop-opacity="0.52"/><stop offset="0.55" stop-color="${d}" stop-opacity="0.22"/><stop offset="1" stop-color="${d}" stop-opacity="0.86"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
  return "";
}

// ---- soft-shadow card ----
function card(x, y, w, h, r, fill, stroke) {
  let s = "";
  for (const [dy, o, sp] of [[34, 0.09, 46], [20, 0.13, 26], [9, 0.17, 12]])
    s += `<rect x="${x - sp / 2}" y="${y + dy}" width="${w + sp}" height="${h}" rx="${r + 8}" fill="#000" opacity="${o}"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="1.5"` : ""}/>`;
  return s;
}
// browser-framed screenshot with focus Ken-Burns. kb {s0,s1,fx0,fy0,fx1,fy1}
function browserShot(uri, iw, ih, box, ts, dur, kb = {}) {
  const bar = 46, w = box.w, imgH = Math.round(w * ih / iw), h = imgH + bar, x = box.x, y = box.y;
  const p = easeInOutCubic(clamp(ts / dur));
  const sc = lerp(kb.s0 ?? 1.08, kb.s1 ?? 1.0, p);
  const fx = lerp(kb.fx0 ?? 0.5, kb.fx1 ?? 0.5, p), fy = lerp(kb.fy0 ?? 0.5, kb.fy1 ?? 0.5, p);
  const cx = x + w / 2, cy = y + bar + imgH / 2, panX = (0.5 - fx) * w, panY = (0.5 - fy) * imgH;
  const cid = "cs" + Math.round(x + y + w);
  let g = card(x, y, w, h, 16, "#0b2e37", "rgba(124,242,216,0.22)");
  g += `<rect x="${x}" y="${y}" width="${w}" height="${bar}" rx="16" fill="#0E3A44"/><rect x="${x}" y="${y + bar - 16}" width="${w}" height="16" fill="#0E3A44"/>`;
  g += `<circle cx="${x + 28}" cy="${y + bar / 2}" r="6.5" fill="#FF5F57"/><circle cx="${x + 52}" cy="${y + bar / 2}" r="6.5" fill="#FEBC2E"/><circle cx="${x + 76}" cy="${y + bar / 2}" r="6.5" fill="#28C840"/>`;
  g += `<rect x="${x + 104}" y="${y + 13}" width="${w - 160}" height="20" rx="10" fill="#07262e"/><text x="${x + 124}" y="${y + 28}" font-family="${F.body}" font-size="13" fill="${C.kelp}">phishsimai.com</text>`;
  g += `<clipPath id="${cid}"><rect x="${x}" y="${y + bar}" width="${w}" height="${imgH}" rx="2"/></clipPath>`;
  g += `<g clip-path="url(#${cid})"><g transform="translate(${cx} ${cy}) scale(${sc.toFixed(4)}) translate(${(-cx + panX).toFixed(1)} ${(-cy + panY).toFixed(1)})"><image x="${x}" y="${y + bar}" width="${w}" height="${imgH}" href="${uri}" preserveAspectRatio="xMidYMid slice"/></g></g>`;
  g += `<rect x="${x}" y="${y + bar}" width="${w}" height="${imgH}" rx="2" fill="none" stroke="rgba(124,242,216,0.10)"/>`;
  // soft mirrored reflection beneath the frame
  g += `<clipPath id="rc${cid}"><rect x="${x}" y="${y + h + 8}" width="${w}" height="82"/></clipPath>`;
  g += `<g clip-path="url(#rc${cid})" opacity="0.16"><g transform="translate(0 ${(2 * (y + h + 8)).toFixed(1)}) scale(1 -1)"><image x="${x}" y="${y + bar}" width="${w}" height="${imgH}" href="${uri}" preserveAspectRatio="xMidYMid slice"/></g></g>`;
  return { svg: g, h, box: { x, y, w, h } };
}
function chips(items, x, y, ts, start = 0.6, color = C.glow) {
  let cx = x, out = "";
  items.forEach((it, i) => {
    const p = clamp(easeOutExpo(win(ts, start + i * 0.12, 0.5)));
    const tw = measureW(it, F.bodySemi, 24), w = tw + 70;
    out += `<g transform="translate(${cx} ${y})" opacity="${p.toFixed(3)}">
      <rect x="0" y="-34" width="${w}" height="52" rx="26" fill="rgba(124,242,216,0.08)" stroke="${color}" stroke-opacity="0.5"/>
      <circle cx="30" cy="-8" r="5" fill="${color}"/><text x="50" y="1" font-family="${F.bodySemi}" font-size="24" fill="${C.foam}">${esc(it)}</text></g>`;
    cx += w + 18;
  });
  return out;
}
function gauge(cx, cy, R, target, ts, startAt = 0.3, dur = 1.8) {
  const p = easeOutExpo(win(ts, startAt, dur)), val = Math.round(target * p);
  const a0 = -222, a1 = 42, rad = (d) => d * Math.PI / 180;
  const pol = (d) => [cx + R * Math.cos(rad(d)), cy + R * Math.sin(rad(d))];
  const arc = (f, t, col, wd, op = 1) => { const [x0, y0] = pol(f), [x1, y1] = pol(t); const large = (t - f) > 180 ? 1 : 0; return `<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linecap="round" opacity="${op}"/>`; };
  const ang = a0 + (a1 - a0) * (val / 100), col = val < 34 ? C.glow : val < 67 ? C.amber : C.lure;
  let g = "";
  for (let i = 0; i <= 10; i++) { const d = a0 + (a1 - a0) * i / 10, [tx, ty] = pol(d + 0), [ox, oy] = [cx + (R + 20) * Math.cos(rad(d)), cy + (R + 20) * Math.sin(rad(d))]; g += `<line x1="${(cx + (R + 12) * Math.cos(rad(d))).toFixed(1)}" y1="${(cy + (R + 12) * Math.sin(rad(d))).toFixed(1)}" x2="${ox.toFixed(1)}" y2="${oy.toFixed(1)}" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>`; }
  g += arc(a0, a1, "rgba(255,255,255,0.08)", 22);
  g += arc(a0, ang, col, 22);
  g += `<text x="${cx}" y="${cy + 24}" text-anchor="middle" font-family="${F.black}" font-size="150" fill="${C.foam}">${val}</text>`;
  g += `<text x="${cx}" y="${cy + 72}" text-anchor="middle" font-family="${F.bodySemi}" font-size="24" letter-spacing="2" fill="${C.kelp}">${Lp("RİSK SKORU · 0–100","RISK SCORE · 0–100")}</text>`;
  return g;
}
function templateDrift(ts, uris) {
  let out = ""; const cols = 6, rows = 2, tw = 148, th = 148, gx = 38, gy = 38;
  const gridW = cols * tw + (cols - 1) * gx, ox = (W - gridW) / 2, oy = 362; let k = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, p = clamp(easeOutExpo(win(ts, 0.2 + i * 0.05, 0.6))), drift = Math.sin(ts * 1.0 + i) * 5;
    const x = ox + c * (tw + gx), y = oy + r * (th + gy) + drift, uri = uris[k % uris.length]; k++;
    out += `<g opacity="${p.toFixed(3)}" transform="translate(${x} ${y.toFixed(1)})">${card(0, 0, tw, th, 20, "#ffffff", "rgba(124,242,216,0.18)")}<image x="22" y="22" width="${tw - 44}" height="${th - 44}" href="${uri}" preserveAspectRatio="xMidYMid meet"/></g>`;
  }
  return out;
}

// ---- bespoke animated panels ----
function panelDarkweb(ts) {
  const x = 812, y = 220, w = 950, h = 580;
  let g = card(x, y, w, h, 20, "#07252d", "rgba(255,61,127,0.28)");
  g += `<rect x="${x}" y="${y}" width="${w}" height="56" rx="20" fill="#0c2e37"/><rect x="${x}" y="${y + 40}" width="${w}" height="16" fill="#0c2e37"/>`;
  g += `<circle cx="${x + 26}" cy="${y + 28}" r="6" fill="${C.lure}"/><text x="${x + 46}" y="${y + 34}" font-family="${F.bodySemi}" font-size="20" fill="${C.foam}">${Lp("Karanlık Ağ Maruziyeti","Dark Web Exposure")}</text>`;
  const rows = [["ayse.k@•••••••", "LinkedIn · 2024"], ["m.demir@•••••••", "Dropbox · 2023"], ["info@•••••••", "Collection #1"], ["b.yilmaz@•••••••", "Twitter · 2022"], ["kargo@•••••••", "Canva · 2023"]];
  rows.forEach((r, i) => {
    const p = clamp(easeOutQuart(win(ts, 0.5 + i * 0.18, 0.5))), ry = y + 96 + i * 72;
    g += `<g opacity="${p.toFixed(3)}" transform="translate(${(1 - p) * 30} 0)"><rect x="${x + 28}" y="${ry}" width="${w - 56}" height="56" rx="12" fill="rgba(255,61,127,0.06)" stroke="rgba(255,61,127,0.18)"/>
      <circle cx="${x + 56}" cy="${ry + 28}" r="7" fill="${C.lure}"/>
      <text x="${x + 80}" y="${ry + 35}" font-family="${F.body}" font-size="22" fill="${C.foam}">${esc(r[0])}</text>
      <text x="${x + w - 44}" y="${ry + 35}" text-anchor="end" font-family="${F.body}" font-size="18" fill="${C.kelp}">${esc(r[1])}</text></g>`;
  });
  // big count + ücretsiz badge on the right of the scene handled by caller
  return { svg: g, box: { x, y, w, h } };
}
function panelChannels(ts) {
  // phone (SMS/smishing) on the right + an Outlook report mini-card with "Phishing Bildir"
  const phx = 1368, phy = 232, phw = 350, phh = 560;
  let g = card(phx, phy, phw, phh, 34, "#0a2b33", "rgba(124,242,216,0.22)");
  g += `<rect x="${phx + phw / 2 - 34}" y="${phy + 16}" width="68" height="8" rx="4" fill="#07262e"/>`;
  g += `<text x="${phx + 24}" y="${phy + 54}" font-family="${F.bodySemi}" font-size="17" fill="${C.kelp}">${Lp("SMS · Bilinmeyen","SMS · Unknown")}</text>`;
  const p1 = clamp(easeOutQuart(win(ts, 0.5, 0.5)));
  g += `<g opacity="${p1.toFixed(3)}"><rect x="${phx + 22}" y="${phy + 76}" width="${phw - 70}" height="104" rx="16" fill="rgba(124,242,216,0.10)" stroke="rgba(124,242,216,0.25)"/>
    <text x="${phx + 40}" y="${phy + 110}" font-family="${F.body}" font-size="17" fill="${C.foam}">${Lp("Kargonuz teslim","Your parcel could")}</text>
    <text x="${phx + 40}" y="${phy + 134}" font-family="${F.body}" font-size="17" fill="${C.foam}">${Lp("edilemedi. Doğrulayın:","not be delivered:")}</text>
    <text x="${phx + 40}" y="${phy + 162}" font-family="${F.body}" font-size="17" fill="${C.glow}">psim.co/dogrula</text></g>`;
  const p2 = clamp(easeOutQuart(win(ts, 0.95, 0.5)));
  g += `<g opacity="${p2.toFixed(3)}"><rect x="${phx + 70}" y="${phy + 210}" width="${phw - 110}" height="76" rx="16" fill="rgba(255,61,127,0.12)" stroke="rgba(255,61,127,0.3)"/>
    <text x="${phx + 90}" y="${phy + 244}" font-family="${F.body}" font-size="17" fill="${C.foam}">${Lp("İndirim kazandınız!","You won a reward!")}</text>
    <text x="${phx + 90}" y="${phy + 268}" font-family="${F.body}" font-size="16" fill="${C.glow}">bit.ly/hediye</text></g>`;
  // Outlook report mini-card
  const ex = 812, ey = 300, ew = 490, eh = 300;
  g += card(ex, ey, ew, eh, 16, "#0b2e37", "rgba(124,242,216,0.2)");
  g += `<rect x="${ex}" y="${ey}" width="${ew}" height="46" rx="16" fill="#0e3a44"/><text x="${ex + 20}" y="${ey + 30}" font-family="${F.bodySemi}" font-size="16" fill="${C.foam}">${Lp("Outlook · Gelen Kutusu","Outlook · Inbox")}</text>`;
  const pe = clamp(easeOutQuart(win(ts, 0.6, 0.5)));
  g += `<g opacity="${pe.toFixed(3)}"><text x="${ex + 20}" y="${ey + 92}" font-family="${F.bodySemi}" font-size="19" fill="${C.foam}">${Lp("Hesabınız askıya alındı","Your account is suspended")}</text>
    <text x="${ex + 20}" y="${ey + 120}" font-family="${F.body}" font-size="15" fill="${C.kelp}">destek@guvenli-giris.co</text></g>`;
  const bp = 0.5 + 0.5 * Math.sin(ts * 4.2), click = ts > 1.5 ? clamp((ts - 1.5) / 0.4) : 0, bx = ex + 20, by = ey + eh - 72;
  g += `<g transform="translate(${bx} ${by})"><rect x="0" y="0" width="244" height="50" rx="25" fill="${C.glow}" opacity="${(0.85 + 0.15 * bp).toFixed(3)}"/><text x="122" y="32" text-anchor="middle" font-family="${F.bodySemi}" font-size="19" fill="#06252e">${Lp("⚑ Phishing Bildir","⚑ Report Phishing")}</text>${click ? `<circle cx="122" cy="25" r="${(click * 160).toFixed(0)}" fill="${C.glow}" opacity="${(0.25 * (1 - click)).toFixed(3)}"/>` : ""}</g>`;
  return { svg: g, box: { x: ex, y: ey, w: phx + phw - ex, h: phh } };
}
function panelMia(ts) {
  const x = 812, y = 232, w = 950, h = 560;
  let g = card(x, y, w, h, 22, "#0a2b33", "rgba(124,242,216,0.22)");
  g += `<rect x="${x}" y="${y}" width="${w}" height="64" rx="22" fill="#0e3a44"/><rect x="${x}" y="${y + 44}" width="${w}" height="20" fill="#0e3a44"/>`;
  g += `<circle cx="${x + 42}" cy="${y + 32}" r="18" fill="${C.glow}"/><path d="M ${x + 30} ${y + 32} l 16 -9 l 0 18 z" fill="#06252e"/><circle cx="${x + 47}" cy="${y + 32}" r="2.5" fill="#06252e"/>`;
  g += `<text x="${x + 72}" y="${y + 30}" font-family="${F.bodySemi}" font-size="22" fill="${C.foam}">Mia</text><text x="${x + 72}" y="${y + 52}" font-family="${F.body}" font-size="15" fill="${C.glow}">${Lp("● çevrimiçi · yapay zekâ asistanı","● online · AI assistant")}</text>`;
  const bubbles = [["user", Lp("Yeni bir kampanyayı nasıl başlatırım?","How do I start a new campaign?"), 0.5], ["mia", "", 0.95], ["user", Lp("Riskli çalışanları nasıl görürüm?","How do I see at-risk employees?"), 1.5]];
  bubbles.forEach((b, i) => {
    const p = clamp(easeOutQuart(win(ts, b[2], 0.5))); const mine = b[0] === "user";
    const bw = 620, bx = mine ? x + w - bw - 40 : x + 40, by = y + 92 + i * 118;
    const fill = mine ? "rgba(124,242,216,0.12)" : "rgba(255,255,255,0.05)";
    g += `<g opacity="${p.toFixed(3)}" transform="translate(0 ${(1 - p) * 14})"><rect x="${bx}" y="${by}" width="${bw}" height="${i === 1 ? 96 : 60}" rx="16" fill="${fill}" stroke="rgba(124,242,216,0.16)"/>
      <text x="${bx + 24}" y="${by + 38}" font-family="${F.body}" font-size="21" fill="${C.foam}">${esc(i === 1 ? Lp("Kampanyalar ekranından “Yeni Kampanya”yı","From Campaigns, choose “New Campaign,”") : b[1])}</text>${i === 1 ? `<text x="${bx + 24}" y="${by + 68}" font-family="${F.body}" font-size="21" fill="${C.foam}">${esc(Lp("seçin; bir şablon ya da istem girin.","then pick a template or type a prompt."))}</text>` : ""}</g>`;
  });
  return { svg: g, box: { x, y, w, h } };
}

// ---- scene renderer ----
async function sceneSVG(scene, ts, dur, gt, frameIdx) {
  const env = envelope(ts, dur); let body = "";
  const T = scene.type;
  const bgUri = scene.bg ? await dataUri("bg/" + scene.bg + ".jpg") : null;

  if (T === "headliner") {
    const logo = await dataUri("logo-hi.png");
    const lp = easeOutExpo(win(ts, 0.3, 1.3)), lw = 760, lh = Math.round(760 * 486 / 1629), lx = (W - lw) / 2, ly = 388;
    const sc = lerp(0.93, 1.0, lp);
    // elegant: ring draws around, logo fades, tagline rises, long hold
    const ring = easeInOutCubic(win(ts, 0.1, 1.2)), rr = 250;
    body += `<circle cx="${W / 2}" cy="${ly + lh / 2}" r="${rr}" fill="none" stroke="${C.glow}" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="${(2 * Math.PI * rr).toFixed(0)}" stroke-dashoffset="${((1 - ring) * 2 * Math.PI * rr).toFixed(0)}" transform="rotate(-90 ${W / 2} ${ly + lh / 2})"/>`;
    body += `<g transform="translate(${W / 2} ${ly + lh / 2}) scale(${sc.toFixed(3)}) translate(${-W / 2} ${-(ly + lh / 2)})" opacity="${lp.toFixed(3)}"><image x="${lx}" y="${ly}" width="${lw}" height="${lh}" href="${logo}"/></g>`;
    const sw = easeInOutCubic(win(ts, 1.1, 0.7));
    body += `<rect x="${W / 2 - 200}" y="${ly + lh + 30}" width="${(400 * sw).toFixed(0)}" height="4" rx="2" fill="${C.glow}"/>`;
    body += textBlock([{ text: scene.tagline, font: F.bodyMed, size: 48, fill: C.foam }], ts, { align: "middle", centerY: ly + lh + 108, start: 1.2, dur: 0.7, maxW: 1500 }).svg;
  }

  else if (T === "statement") {
    if (scene.ghost) { const gp = easeOutExpo(win(ts, 0.15, 1.2)); body += `<text x="${W - 110}" y="${scene.ghostY ?? 940}" text-anchor="end" font-family="${F.black}" font-size="${scene.ghostSize ?? 440}" fill="${C.glow}" opacity="${(0.055 * gp).toFixed(3)}">${esc(scene.ghost)}</text>`; }
    const tb = textBlock(scene.lines, ts, { x: scene.x ?? MARGIN, topY: scene.y ?? 400, maxW: scene.maxW ?? SAFE, stagger: 0.14, start: 0.25, dur: 0.62 });
    if (scene.kicker) body += kicker(scene.kicker, scene.x ?? MARGIN, (scene.y ?? 400) - 36);
    body += tb.svg;
    if (scene.chips) body += chips(scene.chips, scene.x ?? MARGIN, tb.bottom + 70, ts, 0.8);
  }

  else if (T === "stat") {
    const p = easeOutExpo(win(ts, 0.25, 1.5)); let shown = scene.value;
    if (scene.countTo != null) shown = scene.fmt ? scene.fmt(scene.countTo * p) : String(Math.round(scene.countTo * p));
    if (scene.kicker) body += kicker(scene.kicker, 0, 300, ts, "middle");
    const sz = fitSize(shown, F.black, 300, SAFE);
    body += `<text x="${W / 2}" y="560" text-anchor="middle" font-family="${F.black}" font-size="${sz}" fill="${C.foam}">${esc(shown)}</text>`;
    body += textBlock([{ text: scene.label, font: F.bodyMed, size: 40, fill: C.glow }], ts, { align: "middle", centerY: 668, start: 0.7, dur: 0.6, maxW: 1400 }).svg;
  }

  else if (T === "shot") {
    const uri = await dataUri(scene.img);
    const bs = browserShot(uri, scene.dim[0], scene.dim[1], scene.box, ts, dur, scene.kb);
    body += bs.svg;
    const tx = scene.textX ?? MARGIN;
    if (scene.kicker) body += kicker(scene.kicker, tx, (scene.ty ?? 400) - 40);
    const tb = textBlock(scene.lines, ts, { x: tx, topY: scene.ty ?? 400, maxW: scene.textW ?? (scene.box.x - tx - 60), stagger: 0.12, start: 0.3, dur: 0.6 });
    body += tb.svg;
    if (scene.chips) body += chips(scene.chips, tx, tb.bottom + 56, ts, 0.75);
  }

  else if (T === "gauge") {
    body += gauge(560, 540, 230, scene.target ?? 73, ts);
    if (scene.kicker) body += kicker(scene.kicker, 912, 352);
    const tb = textBlock(scene.lines, ts, { x: 912, topY: 404, maxW: 860, stagger: 0.12, start: 0.3, dur: 0.6 });
    body += tb.svg;
    if (scene.chips) body += chips(scene.chips, 912, tb.bottom + 60, ts, 0.8);
  }

  else if (T === "templates") {
    const uris = await Promise.all(scene.logos.map((l) => dataUri("tpl/" + l + ".png")));
    body += textBlock(scene.lines, ts, { align: "middle", centerY: 232, stagger: 0.1, start: 0.1, dur: 0.55, maxW: 1500 }).svg;
    body += templateDrift(ts, uris);
    const sp = clamp(easeOutExpo(win(ts, 0.5, 1.0)));
    const sz = fitSize(scene.big, F.black, 104, 1400);
    body += `<text x="${W / 2}" y="862" text-anchor="middle" font-family="${F.black}" font-size="${sz}" fill="${C.glow}" opacity="${sp.toFixed(3)}">${esc(scene.big)}</text>`;
  }

  else if (T === "panel") {
    let p;
    if (scene.panel === "darkweb") p = panelDarkweb(ts);
    else if (scene.panel === "channels") p = panelChannels(ts);
    else if (scene.panel === "mia") p = panelMia(ts);
    body += p.svg;
    const tx = scene.textX ?? (scene.panel === "channels" ? MARGIN : 1230);
    if (scene.panel === "channels") {
      // text at bottom-left under phone? put kicker+headline top-left area is occupied; place right side
    }
    if (scene.kicker) body += kicker(scene.kicker, tx, (scene.ty ?? 320) - 40);
    const tb = textBlock(scene.lines, ts, { x: tx, topY: scene.ty ?? 320, maxW: scene.textW ?? (W - tx - MARGIN), stagger: 0.12, start: 0.3, dur: 0.6 });
    body += tb.svg;
    if (scene.badge) { const bp = clamp(easeOutExpo(win(ts, 0.8, 0.6))); body += `<g opacity="${bp.toFixed(3)}" transform="translate(${tx} ${tb.bottom + 50})"><rect x="0" y="-36" width="${measureW(scene.badge, F.bodySemi, 26) + 72}" height="56" rx="28" fill="${C.glow}"/><text x="36" y="2" font-family="${F.bodySemi}" font-size="26" fill="#06252e">✓ ${esc(scene.badge)}</text></g>`; }
    if (scene.chips) body += chips(scene.chips, tx, tb.bottom + 56, ts, 0.8);
  }

  else if (T === "endcard") {
    const logo = await dataUri("logo-hi.png");
    const lp = easeOutExpo(win(ts, 0.1, 0.95)), lw = 500, lh = Math.round(500 * 486 / 1629), lx = (W - lw) / 2, ly = 300;
    body += `<g opacity="${lp.toFixed(3)}"><image x="${lx}" y="${ly}" width="${lw}" height="${lh}" href="${logo}"/></g>`;
    body += textBlock([{ text: scene.cta, font: F.black, size: 66, fill: C.foam }], ts, { align: "middle", centerY: 560, start: 0.5, dur: 0.6, maxW: 1500 }).svg;
    const up = easeOutCubic(win(ts, 0.9, 0.6)), bw = measureW(scene.button, F.bodySemi, 30) + 90;
    body += `<g opacity="${up.toFixed(3)}"><rect x="${W / 2 - bw / 2}" y="660" width="${bw}" height="72" rx="36" fill="${C.lure}"/><text x="${W / 2}" y="706" text-anchor="middle" font-family="${F.bodySemi}" font-size="30" fill="#fff">${esc(scene.button)}</text></g>`;
    body += `<text x="${W / 2}" y="812" text-anchor="middle" font-family="${F.bodyMed}" font-size="27" fill="${C.kelp}" opacity="${up.toFixed(3)}">${esc(scene.foot)}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
${bgUri ? bgImage(bgUri, ts, dur) : background(gt)}
${scene.scrim ? scrim(scene.scrim) : ""}
<g opacity="${env.op.toFixed(3)}" transform="translate(${W / 2} ${H / 2}) scale(${env.sc.toFixed(4)}) translate(${-W / 2} ${-H / 2})">
${body}
</g>
${grade(frameIdx)}
</svg>`;
}

async function ffdur(f) { try { return parseFloat(await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nk=1:nw=1", f])) || 0; } catch { return 0; } }

async function computeDurations() {
  const durs = [];
  for (const s of SCRIPT) {
    if (s.audio) {
      const d = await ffdur(path.join(AUDIODIR, s.audio));
      const motion = s.type === "shot" || s.type === "panel" || s.type === "gauge" || s.type === "templates";
      const extra = motion ? 2.9 : s.type === "endcard" ? 1.5 : 0.9; // breathing room; motion scenes hold longer under slow parallax Ken-Burns
      durs.push(Math.max(s.min ?? 3.5, d + (s.lead ?? 0.35) + (s.tail ?? 0.7) + extra));
    } else durs.push(s.seconds);
  }
  return durs;
}

async function renderClip(scene, idx, dur, startSec, env, fdir) {
  const nF = Math.round(dur * FPS), pad = (n) => String(n).padStart(4, "0");
  let next = 0;
  const worker = async () => { while (true) { const i = next++; if (i >= nF) break; const ts = i / FPS, gt = startSec + ts; const svg = await sceneSVG(scene, ts, dur, gt, i); const sf = path.join(fdir, `f${pad(i)}.svg`), pf = path.join(fdir, `f${pad(i)}.png`); await fs.writeFile(sf, svg); await run("rsvg-convert", ["-w", String(W), "-h", String(H), "-b", "#021519", sf, "-o", pf], env); await fs.rm(sf, { force: true }); } };
  await Promise.all([worker(), worker()]);
  const clip = path.join(WORK, `clip-${pad(idx)}.mp4`);
  await run("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(fdir, "f%04d.png"), "-t", String(dur), "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(FPS), clip], env);
  for (const f of await fs.readdir(fdir)) await fs.rm(path.join(fdir, f), { force: true });
}

async function buildMusic(D, env) {
  const mf = path.join(WORK, "music.wav");
  const notes = [65.41, 130.81, 155.56, 196.0, 233.08, 392.0];
  const vols = [0.5, 0.42, 0.32, 0.3, 0.22, 0.12];
  const inputs = []; notes.forEach((n) => { inputs.push("-f", "lavfi", "-t", String(D + 2), "-i", `sine=frequency=${n}:sample_rate=44100`); });
  const fc = notes.map((n, i) => `[${i}:a]volume=${vols[i]}[a${i}]`).join(";") + ";" +
    notes.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${notes.length}:normalize=0[mix];` +
    `[mix]tremolo=f=0.12:d=0.4,aecho=0.8:0.88:900|1700:0.35|0.22,highpass=f=42,lowpass=f=2400,volume=2.0[m]`;
  await run("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", fc, "-map", "[m]", "-t", String(D), "-ar", "44100", mf], env);
  return mf;
}

async function main() {
  SCRIPT = (await import(LANG === "en" ? "./script.en.mjs" : "./script.tr.mjs")).SCRIPT;
  const argi = (f, d) => { const i = process.argv.indexOf(f); return i >= 0 ? parseInt(process.argv[i + 1]) : d; };
  const probe = process.argv.includes("--probe");
  const from = probe ? 0 : argi("--from", 0), to = probe ? Math.min(2, SCRIPT.length - 1) : argi("--to", SCRIPT.length - 1);
  const finalizeOnly = process.argv.includes("--finalize");
  const env = { ...process.env, FONTCONFIG_FILE: path.join(ASSETS, "fonts.conf") };
  GRAIN = await dataUri("grain.png");
  await fs.mkdir(WORK, { recursive: true }); await fs.mkdir(OUTDIR, { recursive: true });
  const fdir = path.join(WORK, "frames"); await fs.mkdir(fdir, { recursive: true });

  if (process.argv.includes("--stills")) {
    const sdir = path.join(OUTDIR, "stills"); await fs.mkdir(sdir, { recursive: true });
    for (let i = 0; i < SCRIPT.length; i++) {
      const ts = SCRIPT[i].type === "stat" || SCRIPT[i].type === "gauge" ? 2.6 : 2.2;
      const svg = await sceneSVG(SCRIPT[i], ts, 6, 10 + i * 6, Math.round(ts * FPS));
      const sf = path.join(sdir, `_${i}.svg`), pf = path.join(sdir, `${String(i).padStart(2, "0")}-${SCRIPT[i].id}.png`);
      await fs.writeFile(sf, svg); await run("rsvg-convert", ["-w", String(W), "-h", String(H), "-b", "#021519", sf, "-o", pf], env); await fs.rm(sf, { force: true });
      console.log("still", SCRIPT[i].id);
    }
    return;
  }
  const durs = await computeDurations();
  const starts = []; let acc = 0; for (const d of durs) { starts.push(acc); acc += d; }
  console.log("total", acc.toFixed(1), "s over", SCRIPT.length, "scenes:", durs.map((d) => d.toFixed(1)).join(","));

  if (!finalizeOnly) {
    for (let i = from; i <= to; i++) { const t0 = Date.now(); await renderClip(SCRIPT[i], i, durs[i], starts[i], env, fdir); console.log(`  clip ${i} ${SCRIPT[i].id} ${durs[i].toFixed(1)}s -> ${((Date.now() - t0) / 1000).toFixed(1)}s`); }
    if (!probe && to < SCRIPT.length - 1) { console.log(`rendered ${from}..${to}; run next then --finalize`); return; }
  }

  // concat silent video
  const pad = (n) => String(n).padStart(4, "0");
  const n = probe ? (to + 1) : SCRIPT.length;
  const clips = []; for (let i = 0; i < n; i++) clips.push(path.join(WORK, `clip-${pad(i)}.mp4`));
  const list = path.join(WORK, "concat.txt"); await fs.writeFile(list, clips.map((c) => `file '${c}'`).join("\n") + "\n");
  const silent = path.join(WORK, "silent.mp4");
  await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", silent], env);
  const D = await ffdur(silent);

  // build audio: VO placed at scene starts, music ducked under VO
  const voInputs = [], voFilters = []; let vi = 0;
  for (let i = 0; i < n; i++) {
    if (!SCRIPT[i].audio) continue; const af = path.join(AUDIODIR, SCRIPT[i].audio);
    try { await fs.access(af); } catch { continue; }
    const delay = Math.round((starts[i] + (SCRIPT[i].lead ?? 0.35)) * 1000);
    voInputs.push("-i", af); voFilters.push(`[${vi + 1}:a]adelay=${delay}|${delay},volume=1.0[v${vi}]`); vi++;
  }
  const outName = probe ? ("probe2-"+LANG+".mp4") : ("phishsimai-intro-"+LANG+".mp4");
  const outMp4 = path.join(OUTDIR, outName);
  if (vi === 0) { await run("ffmpeg", ["-y", "-loglevel", "error", "-i", silent, "-c", "copy", outMp4], env); console.log("OUTPUT (no audio)", outMp4, D.toFixed(1)); return; }
  const music = await buildMusic(D, env);
  const voMix = voFilters.join(";") + ";" + Array.from({ length: vi }, (_, k) => `[v${k}]`).join("") + `amix=inputs=${vi}:normalize=0,apad[vo];` +
    `[vo]atrim=0:${D},asetpts=N/SR/TB,asplit=2[voA][voB];` +
    `[${vi + 1}:a]volume=0.25[mus];` +
    `[mus][voB]sidechaincompress=threshold=0.02:ratio=9:attack=25:release=320[musd];` +
    `[voA][musd]amix=inputs=2:normalize=0,afade=t=in:st=0:d=1.5,afade=t=out:st=${(D - 2.5).toFixed(2)}:d=2.5,alimiter=limit=0.95[aout]`;
  await run("ffmpeg", ["-y", "-loglevel", "error", "-i", silent, ...voInputs, "-i", music,
    "-filter_complex", voMix, "-map", "0:v", "-map", "[aout]",
    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest", "-movflags", "+faststart", outMp4], env);
  const fd = await ffdur(outMp4);
  console.log("OUTPUT", outMp4, fd.toFixed(1) + "s VOICED+MUSIC");
}
main().catch((e) => { console.error(e); process.exit(1); });
