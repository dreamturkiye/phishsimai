// PS-TRIAL-UNBLOCK-01 — the CSV target-import parser must accept what trial admins
// actually upload: Turkish Excel (semicolon + UTF-8 BOM + Turkish headers) and plain
// English comma CSV — and must surface per-row errors instead of silently dropping rows.
import { describe, expect, it } from "vitest";
import { detectDelimiter, normalizeHeader, parseTargetsCsv, splitCsvLine, splitFullName } from "../../shared/csvImport";

describe("normalizeHeader — case- and Turkish-diacritic-insensitive", () => {
  it("maps Turkish headers to canonical keys", () => {
    expect(normalizeHeader("E-Posta")).toBe("eposta");
    expect(normalizeHeader("E-POSTA ADRESİ")).toBe("epostaadresi");
    expect(normalizeHeader("Soyadı")).toBe("soyadi");
    expect(normalizeHeader("ÜNVAN")).toBe("unvan");
    expect(normalizeHeader("Departman")).toBe("departman");
    expect(normalizeHeader("BÖLÜM")).toBe("bolum");
    expect(normalizeHeader("İsim")).toBe("isim");
    expect(normalizeHeader("Adı")).toBe("adi");
  });
  it("maps English variants", () => {
    expect(normalizeHeader(" First Name ")).toBe("firstname");
    expect(normalizeHeader("Email Address")).toBe("emailaddress");
  });
});

describe("delimiter detection", () => {
  it("prefers semicolon when the header uses it (Turkish Excel)", () => {
    expect(detectDelimiter("E-posta;Ad;Soyad")).toBe(";");
    expect(detectDelimiter("email,first name,last name")).toBe(",");
  });
  it("ignores delimiters inside quotes", () => {
    expect(detectDelimiter('"a;b;c;d",email,name')).toBe(",");
  });
});

describe("splitCsvLine — quote-aware", () => {
  it("keeps quoted delimiters and unescapes doubled quotes", () => {
    expect(splitCsvLine('a,"b,c","d""e"', ",")).toEqual(["a", "b,c", 'd"e']);
    expect(splitCsvLine("x;;y", ";")).toEqual(["x", "", "y"]);
  });
});

describe("splitFullName", () => {
  it("last word is the last name; multi-word first names survive", () => {
    expect(splitFullName("Ayşe Nur Yılmaz")).toEqual({ firstName: "Ayşe Nur", lastName: "Yılmaz" });
    expect(splitFullName("Madonna")).toEqual({ firstName: "Madonna", lastName: "" });
  });
});

describe("parseTargetsCsv — end to end", () => {
  it("parses a Turkish Excel export: BOM + semicolons + Turkish headers", () => {
    const csv = "﻿E-posta;Ad;Soyad;Ünvan;Departman\n" +
      "ayse.yilmaz@ornek.com;Ayşe;Yılmaz;Uzman;Finans\n" +
      "mehmet@ornek.com;Mehmet;Öz;;BT\n";
    const r = parseTargetsCsv(csv);
    expect(r.ok).toBe(true);
    expect(r.delimiter).toBe(";");
    expect(r.errors).toEqual([]);
    expect(r.rows).toHaveLength(2);
    expect(r.rows[0]).toMatchObject({ email: "ayse.yilmaz@ornek.com", firstName: "Ayşe", lastName: "Yılmaz", title: "Uzman", departmentName: "Finans" });
    expect(r.rows[1].title).toBeUndefined();
  });

  it("parses English comma CSV and a combined name column", () => {
    const csv = "Email,Name,Department\njane.doe@acme.com,Jane Mary Doe,Finance\n";
    const r = parseTargetsCsv(csv);
    expect(r.rows[0]).toMatchObject({ firstName: "Jane Mary", lastName: "Doe", email: "jane.doe@acme.com", departmentName: "Finance" });
  });

  it("flags invalid, missing and in-file duplicate e-mails with line numbers; first occurrence wins", () => {
    const csv = "email,ad\n" +
      "good@acme.com,Ok\n" + // line 2
      "not-an-email,Bad\n" + // line 3
      ",NoMail\n" + // line 4
      "GOOD@acme.com,Dupe\n"; // line 5 — case-insensitive duplicate
    const r = parseTargetsCsv(csv);
    expect(r.rows).toHaveLength(1);
    expect(r.totalDataLines).toBe(4);
    expect(r.errors).toEqual([
      { line: 3, email: "not-an-email", reason: "invalidEmail" },
      { line: 4, reason: "missingEmail" },
      { line: 5, email: "good@acme.com", reason: "duplicateInFile" },
    ]);
  });

  it("reports a missing e-mail column instead of guessing", () => {
    const r = parseTargetsCsv("ad,soyad\nAyşe,Yılmaz\n");
    expect(r.ok).toBe(false);
    expect(r.emailColumnFound).toBe(false);
  });

  it("handles CRLF and skips blank lines", () => {
    const r = parseTargetsCsv("email\r\n\r\na@b.com\r\n\r\n");
    expect(r.rows).toHaveLength(1);
    expect(r.totalDataLines).toBe(1);
  });
});
