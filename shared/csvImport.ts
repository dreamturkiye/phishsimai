// PS-TRIAL-UNBLOCK-01 — flexible CSV target import parser.
// PURE and dependency-free: used by the Targets screen (client) and unit-tested under
// server/os/csvImport.test.ts (vitest only picks up server/** tests). Built for the files
// trial admins actually upload: Turkish Excel exports semicolon-delimited CSV with a UTF-8
// BOM and Turkish headers (E-posta / Ad / Soyad / Departman), US exports comma-delimited
// English headers. Header matching is case- and diacritic-insensitive.

export interface CsvTargetRow {
  line: number; // 1-based line number in the file (for error reporting)
  firstName: string;
  lastName: string;
  email: string;
  title?: string;
  departmentName?: string;
}

export type CsvRowErrorReason = "missingEmail" | "invalidEmail" | "duplicateInFile";

export interface CsvRowError {
  line: number;
  email?: string;
  reason: CsvRowErrorReason;
}

export interface CsvParseResult {
  ok: boolean;
  /** false when no e-mail column could be identified in the header row */
  emailColumnFound: boolean;
  delimiter: "," | ";";
  rows: CsvTargetRow[];
  errors: CsvRowError[];
  totalDataLines: number;
}

// Deliberately the same shape of strictness as server/lib/complianceGuard EMAIL_RE,
// with a 2+ char TLD so "a@b.c" junk rows surface as errors instead of import noise.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Lowercase, strip Turkish diacritics and everything non-alphanumeric: "E-Posta Adresi" → "epostaadresi". */
export function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // combining marks: ç ğ ö ş ü and İ's dot
    .replace(/ı/g, "i") // dotless ı does not decompose
    .replace(/[^a-z0-9]/g, "");
}

const HEADERS = {
  email: ["email", "emailaddress", "eposta", "epostaadresi", "emailadresi", "mail", "mailadresi"],
  firstName: ["firstname", "first", "ad", "adi", "givenname"],
  lastName: ["lastname", "last", "surname", "soyad", "soyadi", "familyname"],
  fullName: ["name", "fullname", "isim", "adsoyad", "adisoyadi", "adsoyadi", "isimsoyisim"],
  title: ["title", "jobtitle", "position", "unvan", "gorev", "pozisyon"],
  department: ["department", "departmentname", "departman", "bolum", "birim"],
} as const;

function findColumn(normalized: string[], names: readonly string[]): number {
  for (const n of names) {
    const i = normalized.indexOf(n);
    if (i >= 0) return i;
  }
  return -1;
}

/** Pick ; when the header line has more semicolons than commas outside quotes (Turkish Excel). */
export function detectDelimiter(headerLine: string): "," | ";" {
  let commas = 0;
  let semis = 0;
  let inQuotes = false;
  for (const ch of headerLine) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === ",") commas++;
    else if (!inQuotes && ch === ";") semis++;
  }
  return semis > commas ? ";" : ",";
}

/** Quote-aware single-line split; "" inside a quoted field is an escaped quote. */
export function splitCsvLine(line: string, delimiter: "," | ";"): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

/** "Ayşe Nur Yılmaz" → { firstName: "Ayşe Nur", lastName: "Yılmaz" }; a single word is a first name. */
export function splitFullName(name: string): { firstName: string; lastName: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return { firstName: parts.slice(0, -1).join(" "), lastName: parts[parts.length - 1] };
}

/**
 * Parse employee CSV content. Strips a UTF-8 BOM, accepts , or ; delimiters, maps
 * EN/TR headers flexibly, validates each row's e-mail and de-duplicates within the file
 * (first occurrence wins). Rows the caller must still screen: already-existing targets
 * and unverified domains (org-specific — done by the caller against live data).
 */
export function parseTargetsCsv(content: string): CsvParseResult {
  const raw = content.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const lines = raw.split("\n");
  // first non-empty line is the header
  let headerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim()) { headerIdx = i; break; }
  }
  if (headerIdx < 0) {
    return { ok: false, emailColumnFound: false, delimiter: ",", rows: [], errors: [], totalDataLines: 0 };
  }
  const delimiter = detectDelimiter(lines[headerIdx]);
  const header = splitCsvLine(lines[headerIdx], delimiter).map(normalizeHeader);
  const ei = findColumn(header, HEADERS.email);
  if (ei < 0) {
    return { ok: false, emailColumnFound: false, delimiter, rows: [], errors: [], totalDataLines: 0 };
  }
  const fi = findColumn(header, HEADERS.firstName);
  const li = findColumn(header, HEADERS.lastName);
  const ni = findColumn(header, HEADERS.fullName);
  const ti = findColumn(header, HEADERS.title);
  const di = findColumn(header, HEADERS.department);

  const rows: CsvTargetRow[] = [];
  const errors: CsvRowError[] = [];
  const seen = new Set<string>();
  let totalDataLines = 0;

  for (let i = headerIdx + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    totalDataLines++;
    const line = i + 1; // 1-based, as an editor shows it
    const cells = splitCsvLine(lines[i], delimiter);
    const email = (cells[ei] ?? "").toLowerCase().trim();
    if (!email) { errors.push({ line, reason: "missingEmail" }); continue; }
    if (!EMAIL_RE.test(email)) { errors.push({ line, email, reason: "invalidEmail" }); continue; }
    if (seen.has(email)) { errors.push({ line, email, reason: "duplicateInFile" }); continue; }
    seen.add(email);

    let firstName = fi >= 0 ? (cells[fi] ?? "").trim() : "";
    let lastName = li >= 0 ? (cells[li] ?? "").trim() : "";
    if (!firstName && !lastName && ni >= 0) {
      const s = splitFullName(cells[ni] ?? "");
      firstName = s.firstName;
      lastName = s.lastName;
    }
    const title = ti >= 0 ? (cells[ti] ?? "").trim() : "";
    const departmentName = di >= 0 ? (cells[di] ?? "").trim() : "";
    rows.push({
      line,
      firstName,
      lastName,
      email,
      ...(title ? { title } : {}),
      ...(departmentName ? { departmentName } : {}),
    });
  }

  return { ok: true, emailColumnFound: true, delimiter, rows, errors, totalDataLines };
}
