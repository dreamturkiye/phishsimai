// Small SVG helpers: XML escaping, word-wrap, and a tspan line builder.
import { ADVANCE } from "./theme.js";

export function esc(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Estimate the max characters that fit in `widthPx` at `fontSize` for a font family. */
export function maxChars(widthPx: number, fontSize: number, font: string): number {
  const ratio = ADVANCE[font as keyof typeof ADVANCE] ?? 0.55;
  return Math.max(4, Math.floor(widthPx / (fontSize * ratio)));
}

/** Greedy word-wrap into lines no wider than `widthPx`. */
export function wrap(text: string, widthPx: number, fontSize: number, font: string): string[] {
  const limit = maxChars(widthPx, fontSize, font);
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const candidate = cur ? cur + " " + w : w;
    if (candidate.length <= limit) {
      cur = candidate;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

/** Render wrapped text as a <text> block of <tspan> lines, top-anchored at (x, y). */
export function textBlock(
  text: string,
  opts: {
    x: number;
    y: number;
    widthPx: number;
    fontSize: number;
    font: string;
    weight?: number;
    fill: string;
    lineHeight?: number;
    anchor?: "start" | "middle" | "end";
    letterSpacing?: number;
    uppercase?: boolean;
    maxLines?: number;
  },
): { svg: string; lines: number; height: number } {
  const lh = opts.lineHeight ?? opts.fontSize * 1.25;
  let lines = wrap(opts.uppercase ? text.toLocaleUpperCase("tr-TR") : text, opts.widthPx, opts.fontSize, opts.font);
  if (opts.maxLines && lines.length > opts.maxLines) {
    lines = lines.slice(0, opts.maxLines);
    const last = lines.length - 1;
    lines[last] = lines[last].replace(/[.,;:]?$/, "") + "…";
  }
  const anchor = opts.anchor ?? "start";
  const ls = opts.letterSpacing != null ? ` letter-spacing="${opts.letterSpacing}"` : "";
  const tspans = lines
    .map((ln, i) => `<tspan x="${opts.x}" dy="${i === 0 ? 0 : lh}">${esc(ln)}</tspan>`)
    .join("");
  const svg =
    `<text x="${opts.x}" y="${opts.y}" fill="${opts.fill}" text-anchor="${anchor}"` +
    ` font-family="${opts.font}" font-weight="${opts.weight ?? 400}" font-size="${opts.fontSize}"${ls}>` +
    `${tspans}</text>`;
  return { svg, lines: lines.length, height: (lines.length - 1) * lh + opts.fontSize };
}

export function roundRect(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  extra = "",
): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="${fill}" ${extra}/>`;
}
