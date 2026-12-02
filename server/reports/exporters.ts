// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3-EXPORT-01 — report exporters: CSV, XLSX and PDF (print-to-PDF HTML).
//
//  CSV — RFC-4180 quoting, UTF-8 with a BOM so Excel opens Turkish correctly.
//  XLSX — a minimal, DEPENDENCY-FREE writer: a real .xlsx is a ZIP of OOXML parts. We build the
//         parts and a correct ZIP container (stored, CRC-32) with Node's zlib-free primitives. No
//         npm dependency is added — avoiding a flagged SheetJS/ExcelJS supply-chain surface in a
//         security product. Validated structurally by exporters.test.ts (re-reads the central dir).
//  PDF  — the Turkish-safe HTML print-to-PDF path (same approach as the evidence export); the HTTP
//         route serves the HTML and the browser's "Save as PDF" produces the file.
// ─────────────────────────────────────────────────────────────────────────────
import { deflateRawSync } from "node:zlib";

// ── CSV ────────────────────────────────────────────────────────────────────────
export function toCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const q = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(q).join(","), ...rows.map((r) => r.map(q).join(","))];
  return "﻿" + lines.join("\r\n"); // BOM for Excel UTF-8
}

// ── XLSX (minimal OOXML + ZIP) ───────────────────────────────────────────────────
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function xmlEsc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

type ZipEntry = { name: string; crc: number; csize: number; usize: number; offset: number; method: number };

/** Build a ZIP from named files, deflating each. Returns the archive buffer. */
function buildZip(files: { name: string; content: Buffer }[]): Buffer {
  const chunks: Buffer[] = [];
  const entries: ZipEntry[] = [];
  let offset = 0;
  for (const f of files) {
    const usize = f.content.length;
    const crc = crc32(f.content);
    const deflated = deflateRawSync(f.content);
    // Use deflate unless it would be larger than stored.
    const useDeflate = deflated.length < usize;
    const data = useDeflate ? deflated : f.content;
    const method = useDeflate ? 8 : 0;
    const nameBuf = Buffer.from(f.name, "utf8");
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);        // version needed
    local.writeUInt16LE(0, 6);         // flags
    local.writeUInt16LE(method, 8);    // method
    local.writeUInt16LE(0, 10);        // mod time
    local.writeUInt16LE(0x21, 12);     // mod date (arbitrary, valid)
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(usize, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);        // extra len
    chunks.push(local, nameBuf, data);
    entries.push({ name: f.name, crc, csize: data.length, usize, offset, method });
    offset += local.length + nameBuf.length + data.length;
  }
  const central: Buffer[] = [];
  let centralSize = 0;
  for (const e of entries) {
    const nameBuf = Buffer.from(e.name, "utf8");
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);            // version made by
    c.writeUInt16LE(20, 6);            // version needed
    c.writeUInt16LE(0, 8);
    c.writeUInt16LE(e.method, 10);
    c.writeUInt16LE(0, 12);
    c.writeUInt16LE(0x21, 14);
    c.writeUInt32LE(e.crc, 16);
    c.writeUInt32LE(e.csize, 20);
    c.writeUInt32LE(e.usize, 24);
    c.writeUInt16LE(nameBuf.length, 28);
    c.writeUInt16LE(0, 30);
    c.writeUInt16LE(0, 32);
    c.writeUInt16LE(0, 34);
    c.writeUInt16LE(0, 36);
    c.writeUInt32LE(0, 38);
    c.writeUInt32LE(e.offset, 42);
    central.push(c, nameBuf);
    centralSize += c.length + nameBuf.length;
  }
  const centralOffset = offset;
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(centralOffset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...chunks, ...central, eocd]);
}

function colRef(c: number): string {
  // 0-based column index → A, B, ... Z, AA ...
  let s = "";
  c += 1;
  while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); }
  return s;
}

/** A single-sheet .xlsx workbook from a header row + string/number cells. Returns the file buffer. */
export function toXlsx(sheetName: string, headers: string[], rows: (string | number | null | undefined)[][]): Buffer {
  const allRows = [headers, ...rows];
  const sheetRows = allRows.map((row, r) => {
    const cells = row.map((v, c) => {
      const ref = `${colRef(c)}${r + 1}`;
      if (typeof v === "number" && Number.isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
      const s = v == null ? "" : String(v);
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(s)}</t></is></c>`;
    }).join("");
    return `<row r="${r + 1}">${cells}</row>`;
  }).join("");
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`;
  const safeName = xmlEsc(sheetName.slice(0, 31) || "Sheet1");
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${safeName}" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const b = (s: string) => Buffer.from(s, "utf8");
  return buildZip([
    { name: "[Content_Types].xml", content: b(contentTypes) },
    { name: "_rels/.rels", content: b(rootRels) },
    { name: "xl/workbook.xml", content: b(workbook) },
    { name: "xl/_rels/workbook.xml.rels", content: b(workbookRels) },
    { name: "xl/worksheets/sheet1.xml", content: b(sheetXml) },
  ]);
}

// ── PDF (print-to-PDF HTML) ──────────────────────────────────────────────────────
function esc(s: unknown): string {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** A print-ready HTML table report. Turkish-safe (UTF-8, native font stack). */
export function buildTableReportHtml(opts: { title: string; subtitle?: string; orgName: string; headers: string[]; rows: (string | number | null | undefined)[][]; language: "en" | "tr" }): string {
  const tr = opts.language === "tr";
  const generated = new Date().toLocaleDateString(tr ? "tr-TR" : "en-US", { year: "numeric", month: "long", day: "numeric" });
  const head = opts.headers.map((h) => `<th>${esc(h)}</th>`).join("");
  const body = opts.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("\n") ||
    `<tr><td colspan="${opts.headers.length}">${tr ? "Veri yok." : "No data."}</td></tr>`;
  return `<!DOCTYPE html>
<html lang="${tr ? "tr" : "en"}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(opts.title)} — ${esc(opts.orgName)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", -apple-system, Roboto, Helvetica, Arial, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 28px; }
  .doc { max-width: 980px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 32px; }
  h1 { font-size: 22px; margin: 0 0 2px; }
  .meta { color: #475569; font-size: 13px; margin-bottom: 18px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
  th { background: #0f172a; color: #fff; font-weight: 600; }
  tr:nth-child(even) td { background: #f8fafc; }
  @media print { body { background: #fff; padding: 0; } .doc { border: none; } }
</style></head>
<body><div class="doc">
  <h1>${esc(opts.title)}</h1>
  <div class="meta">${esc(opts.orgName)}${opts.subtitle ? " · " + esc(opts.subtitle) : ""} · ${esc(generated)}</div>
  <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
</div></body></html>`;
}
