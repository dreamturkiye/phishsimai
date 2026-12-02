// Scene → SVG. Each scene renders a full 1920×1080 Concept A frame: background,
// layout content, a persistent brand/progress footer, and a burned-in caption.
import { CA, FONT, CANVAS, MARGIN } from "./theme.js";
import { esc, wrap, textBlock, roundRect } from "./svg.js";
import type { Scene, VideoScript } from "./types.js";

const W = CANVAS.w;
const H = CANVAS.h;

function background(): string {
  return `
    <defs>
      <radialGradient id="glowbg" cx="26%" cy="22%" r="85%">
        <stop offset="0%" stop-color="${CA.reef}" stop-opacity="0.9"/>
        <stop offset="55%" stop-color="${CA.abyss}" stop-opacity="1"/>
        <stop offset="100%" stop-color="${CA.trench}" stop-opacity="1"/>
      </radialGradient>
      <linearGradient id="accentline" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${CA.glow}"/>
        <stop offset="100%" stop-color="${CA.glow}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#glowbg)"/>
    <circle cx="${W * 0.82}" cy="${H * 0.78}" r="420" fill="${CA.glow}" opacity="0.05"/>
    <circle cx="${W * 0.2}" cy="${H * 0.2}" r="300" fill="${CA.glow}" opacity="0.06"/>`;
}

function footer(script: VideoScript, index: number, total: number): string {
  const y = H - 70;
  const barW = 320;
  const barX = W - MARGIN.x - barW;
  const prog = total > 1 ? (index + 1) / total : 1;
  return `
    <text x="${MARGIN.x}" y="${y}" fill="${CA.foam}" font-family="${FONT.display}" font-weight="800"
      font-size="30" letter-spacing="1">PHISHSIM<tspan fill="${CA.glow}"> AI</tspan></text>
    <text x="${MARGIN.x + 196}" y="${y}" fill="${CA.kelp}" font-family="${FONT.text}" font-weight="400"
      font-size="22">Güvenlik Farkındalığı</text>
    <text x="${barX - 70}" y="${y}" fill="${CA.kelp}" font-family="${FONT.text}" font-weight="500"
      font-size="22" text-anchor="end">${index + 1} / ${total}</text>
    ${roundRect(barX, y - 12, barW, 6, 3, "rgba(230,244,241,0.14)")}
    ${roundRect(barX, y - 12, Math.max(6, barW * prog), 6, 3, CA.glow)}`;
}

function kicker(text: string): string {
  const x = MARGIN.x;
  const y = MARGIN.top;
  return `
    ${roundRect(x, y - 34, 56, 8, 4, CA.lure)}
    <text x="${x + 72}" y="${y - 20}" fill="${CA.glow}" font-family="${FONT.text}" font-weight="600"
      font-size="26" letter-spacing="4">${esc(text.toLocaleUpperCase("tr-TR"))}</text>`;
}

function captionBar(scene: Scene): string {
  const text = (scene.caption ?? scene.narration).trim();
  if (!text) return "";
  const size = 34;
  const maxW = W - MARGIN.x * 2 - 80;
  const lines = wrap(text, maxW, size, FONT.text).slice(0, 2);
  const lineH = size * 1.32;
  const boxH = lines.length * lineH + 44;
  const boxY = H - 150 - boxH;
  const boxW = W - MARGIN.x * 2;
  const tspans = lines
    .map((ln, i) => `<tspan x="${W / 2}" dy="${i === 0 ? 0 : lineH}">${esc(ln)}</tspan>`)
    .join("");
  return `
    ${roundRect(MARGIN.x, boxY, boxW, boxH, 18, "rgba(2,21,25,0.72)", `stroke="${CA.border}" stroke-width="1"`)}
    ${roundRect(MARGIN.x, boxY, 6, boxH, 3, CA.glow)}
    <text x="${W / 2}" y="${boxY + 34 + size * 0.1}" fill="${CA.foam}" text-anchor="middle"
      font-family="${FONT.text}" font-weight="500" font-size="${size}">${tspans}</text>`;
}

function iconFor(kind: string | undefined, cx: number, cy: number): string {
  const r = 22;
  if (kind === "dont") {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${CA.lure}" opacity="0.16"/>
      <path d="M ${cx - 9} ${cy - 9} L ${cx + 9} ${cy + 9} M ${cx + 9} ${cy - 9} L ${cx - 9} ${cy + 9}"
        stroke="${CA.lure}" stroke-width="4" stroke-linecap="round"/>`;
  }
  if (kind === "do") {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${CA.glow}" opacity="0.16"/>
      <path d="M ${cx - 10} ${cy + 1} L ${cx - 2} ${cy + 9} L ${cx + 11} ${cy - 8}"
        fill="none" stroke="${CA.glow}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return `<circle cx="${cx}" cy="${cy}" r="6" fill="${CA.glow}"/>`;
}

// ── Layouts ──────────────────────────────────────────────────────────────────

function layoutTitle(scene: Scene): string {
  const x = MARGIN.x;
  const head = textBlock(scene.heading ?? "", {
    x,
    y: 430,
    widthPx: W - MARGIN.x * 2,
    fontSize: 150,
    font: FONT.display,
    weight: 900,
    fill: CA.foam,
    lineHeight: 148,
    uppercase: true,
    maxLines: 2,
  });
  const sub = scene.subheading
    ? textBlock(scene.subheading, {
        x,
        y: 430 + head.height + 70,
        widthPx: W - MARGIN.x * 2 - 300,
        fontSize: 44,
        font: FONT.text,
        weight: 400,
        fill: CA.kelp,
        lineHeight: 58,
        maxLines: 2,
      }).svg
    : "";
  return `${kicker(scene.kicker ?? "")}${head.svg}${sub}`;
}

function layoutStatement(scene: Scene): string {
  const x = MARGIN.x;
  const size = 88;
  const maxW = W - MARGIN.x * 2;
  let lines = wrap(scene.statement ?? "", maxW, size, FONT.display).map((l) => l);
  if (lines.length > 4) lines = lines.slice(0, 4);
  const lineH = size * 1.12;
  const startY = H / 2 - ((lines.length - 1) * lineH) / 2 - 20;
  const hl = (scene.highlight ?? "").toLocaleLowerCase("tr-TR");
  const body = lines
    .map((ln, i) => {
      const y = startY + i * lineH;
      if (hl && ln.toLocaleLowerCase("tr-TR").includes(hl)) {
        const idx = ln.toLocaleLowerCase("tr-TR").indexOf(hl);
        const pre = ln.slice(0, idx);
        const mid = ln.slice(idx, idx + hl.length);
        const post = ln.slice(idx + hl.length);
        return `<text x="${x}" y="${y}" font-family="${FONT.display}" font-weight="800" font-size="${size}">` +
          `<tspan fill="${CA.foam}">${esc(pre)}</tspan>` +
          `<tspan fill="${CA.lure}">${esc(mid)}</tspan>` +
          `<tspan fill="${CA.foam}">${esc(post)}</tspan></text>`;
      }
      return `<text x="${x}" y="${y}" fill="${CA.foam}" font-family="${FONT.display}" font-weight="800" font-size="${size}">${esc(ln)}</text>`;
    })
    .join("");
  return `${kicker(scene.kicker ?? "")}${body}`;
}

function layoutBullets(scene: Scene): string {
  const x = MARGIN.x;
  const head = scene.heading
    ? textBlock(scene.heading, {
        x,
        y: 320,
        widthPx: W - MARGIN.x * 2,
        fontSize: 78,
        font: FONT.display,
        weight: 800,
        fill: CA.foam,
        lineHeight: 80,
        uppercase: true,
        maxLines: 2,
      })
    : { svg: "", height: 0 };
  const bullets = scene.bullets ?? [];
  const startY = 430 + (head.height > 80 ? 70 : 0);
  const rowH = Math.min(118, (H - startY - 320) / Math.max(1, bullets.length));
  const rows = bullets
    .map((b, i) => {
      const cy = startY + i * rowH;
      const icon = iconFor(b.kind, x + 24, cy);
      const t = textBlock(b.text, {
        x: x + 76,
        y: cy + 14,
        widthPx: W - MARGIN.x * 2 - 100,
        fontSize: 42,
        font: FONT.text,
        weight: b.kind === "dont" ? 500 : 400,
        fill: b.kind === "dont" ? "#FFC2D6" : CA.foam,
        lineHeight: 50,
        maxLines: 2,
      }).svg;
      return icon + t;
    })
    .join("");
  return `${kicker(scene.kicker ?? "")}${head.svg}${rows}`;
}

function layoutEmail(scene: Scene): string {
  const em = scene.email!;
  const cardX = MARGIN.x;
  const cardY = 280;
  const cardW = 1060;
  const cardH = 560;
  // Mock mail client header + body.
  const header =
    roundRect(cardX, cardY, cardW, cardH, 20, CA.reef, `stroke="${CA.border}" stroke-width="1"`) +
    `<circle cx="${cardX + 36}" cy="${cardY + 40}" r="9" fill="${CA.lure}"/>` +
    `<circle cx="${cardX + 66}" cy="${cardY + 40}" r="9" fill="${CA.amber}"/>` +
    `<circle cx="${cardX + 96}" cy="${cardY + 40}" r="9" fill="${CA.glow}"/>` +
    roundRect(cardX, cardY + 72, cardW, 1.5, 0, CA.border);
  const senderLine = `<text x="${cardX + 40}" y="${cardY + 132}" font-family="${FONT.text}" font-size="34">` +
    `<tspan fill="${CA.kelp}" font-weight="400">Kimden:</tspan>` +
    `<tspan fill="${CA.foam}" font-weight="600">&#160;${esc(em.sender)}</tspan></text>`;
  const subjLine = textBlock(em.subject, {
    x: cardX + 40,
    y: cardY + 188,
    widthPx: cardW - 80,
    fontSize: 38,
    font: FONT.text,
    weight: 600,
    fill: CA.foam,
    lineHeight: 46,
    maxLines: 1,
  });
  let by = cardY + 256;
  const bodySvg = em.body
    .map((ln) => {
      const t = textBlock(ln, {
        x: cardX + 40,
        y: by,
        widthPx: cardW - 80,
        fontSize: 30,
        font: FONT.text,
        weight: 400,
        fill: CA.kelp,
        lineHeight: 42,
        maxLines: 2,
      });
      by += t.height + 16;
      return t.svg;
    })
    .join("");
  // Cue callouts down the right rail.
  const railX = cardX + cardW + 60;
  const railW = W - railX - MARGIN.x;
  const cues = (em.cues ?? [])
    .slice(0, 4)
    .map((c, i) => {
      const cy = cardY + 20 + i * 136;
      const lbl = textBlock(c.label, {
        x: railX + 28,
        y: cy + 48,
        widthPx: railW - 56,
        fontSize: 30,
        font: FONT.text,
        weight: 600,
        fill: CA.lure,
        lineHeight: 36,
        maxLines: 1,
      });
      const tgt = textBlock(c.target, {
        x: railX + 28,
        y: cy + 86,
        widthPx: railW - 56,
        fontSize: 26,
        font: FONT.text,
        weight: 400,
        fill: CA.foam,
        lineHeight: 32,
        maxLines: 2,
      });
      return (
        roundRect(railX, cy, railW, 116, 14, "rgba(255,61,127,0.10)", `stroke="${CA.lure}" stroke-width="1.5"`) +
        roundRect(railX, cy, 6, 116, 3, CA.lure) +
        lbl.svg +
        tgt.svg
      );
    })
    .join("");
  const head = scene.heading
    ? `<text x="${MARGIN.x}" y="${MARGIN.top + 62}" fill="${CA.foam}" font-family="${FONT.display}" font-weight="800" font-size="56">${esc(scene.heading.toLocaleUpperCase("tr-TR"))}</text>`
    : "";
  return `${kicker(scene.kicker ?? "")}${head}${header}${senderLine}${subjLine.svg}${bodySvg}${cues}`;
}

function layoutCompare(scene: Scene): string {
  const cols = (scene.columns ?? []).slice(0, 2);
  const gap = 60;
  const colW = (W - MARGIN.x * 2 - gap) / 2;
  const top = 300;
  const colH = H - top - 300;
  const head = scene.heading
    ? `<text x="${MARGIN.x}" y="${MARGIN.top + 62}" fill="${CA.foam}" font-family="${FONT.display}" font-weight="800" font-size="56">${esc(scene.heading.toLocaleUpperCase("tr-TR"))}</text>`
    : "";
  const body = cols
    .map((col, ci) => {
      const cx = MARGIN.x + ci * (colW + gap);
      const danger = col.tone === "danger";
      const accent = danger ? CA.lure : CA.glow;
      const fillBg = danger ? "rgba(255,61,127,0.08)" : "rgba(124,242,216,0.08)";
      const title = `<text x="${cx + 36}" y="${top + 68}" fill="${accent}" font-family="${FONT.display}" font-weight="800" font-size="46">${esc(col.title.toLocaleUpperCase("tr-TR"))}</text>`;
      const items = col.items
        .slice(0, 5)
        .map((it, i) => {
          const iy = top + 130 + i * 92;
          const icon = iconFor(danger ? "dont" : "do", cx + 60, iy);
          const t = textBlock(it, {
            x: cx + 104,
            y: iy + 12,
            widthPx: colW - 140,
            fontSize: 34,
            font: FONT.text,
            weight: 400,
            fill: CA.foam,
            lineHeight: 42,
            maxLines: 2,
          }).svg;
          return icon + t;
        })
        .join("");
      return (
        roundRect(cx, top, colW, colH, 20, fillBg, `stroke="${accent}" stroke-width="1.5" stroke-opacity="0.5"`) +
        title +
        items
      );
    })
    .join("");
  return `${kicker(scene.kicker ?? "")}${head}${body}`;
}

function layoutSteps(scene: Scene): string {
  const steps = scene.steps ?? [];
  const head = scene.heading
    ? `<text x="${MARGIN.x}" y="${MARGIN.top + 62}" fill="${CA.foam}" font-family="${FONT.display}" font-weight="800" font-size="56">${esc(scene.heading.toLocaleUpperCase("tr-TR"))}</text>`
    : "";
  const top = 320;
  const rowH = Math.min(150, (H - top - 300) / Math.max(1, steps.length));
  const rows = steps
    .map((s, i) => {
      const cy = top + i * rowH;
      const badge =
        `<circle cx="${MARGIN.x + 40}" cy="${cy}" r="38" fill="${CA.glow}" opacity="0.14"/>` +
        `<text x="${MARGIN.x + 40}" y="${cy + 18}" fill="${CA.glow}" text-anchor="middle" font-family="${FONT.display}" font-weight="900" font-size="52">${s.n}</text>`;
      const t = textBlock(s.text, {
        x: MARGIN.x + 110,
        y: cy + 16,
        widthPx: W - MARGIN.x * 2 - 140,
        fontSize: 44,
        font: FONT.text,
        weight: 400,
        fill: CA.foam,
        lineHeight: 52,
        maxLines: 2,
      }).svg;
      return badge + t;
    })
    .join("");
  return `${kicker(scene.kicker ?? "")}${head}${rows}`;
}

function layoutOutro(scene: Scene): string {
  const x = MARGIN.x;
  const head = textBlock(scene.heading ?? "", {
    x,
    y: 420,
    widthPx: W - MARGIN.x * 2,
    fontSize: 120,
    font: FONT.display,
    weight: 900,
    fill: CA.foam,
    lineHeight: 120,
    uppercase: true,
    maxLines: 2,
  });
  const sub = scene.subheading
    ? textBlock(scene.subheading, {
        x,
        y: 420 + head.height + 60,
        widthPx: W - MARGIN.x * 2 - 200,
        fontSize: 42,
        font: FONT.text,
        weight: 400,
        fill: CA.kelp,
        lineHeight: 56,
        maxLines: 3,
      }).svg
    : "";
  const mark = `<text x="${x}" y="${H - 220}" font-family="${FONT.display}" font-weight="900" font-size="48">` +
    `<tspan fill="${CA.foam}">PHISHSIM</tspan><tspan fill="${CA.glow}"> AI</tspan></text>`;
  return `${kicker(scene.kicker ?? "")}${head.svg}${sub}${mark}`;
}

const LAYOUTS: Record<Scene["layout"], (s: Scene) => string> = {
  title: layoutTitle,
  statement: layoutStatement,
  bullets: layoutBullets,
  email: layoutEmail,
  compare: layoutCompare,
  steps: layoutSteps,
  outro: layoutOutro,
};

export function renderSceneSvg(scene: Scene, script: VideoScript, index: number, total: number): string {
  const content = LAYOUTS[scene.layout](scene);
  const showCaption = scene.layout !== "title" && scene.layout !== "outro";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
${background()}
${content}
${showCaption ? captionBar(scene) : ""}
${footer(script, index, total)}
</svg>`;
}
