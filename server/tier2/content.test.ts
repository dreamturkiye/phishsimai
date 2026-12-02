import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { validateTemplate, subjectKey, type TrTemplate } from "../../scripts/tier2/scenarioLib";
import { scanForRealBrands } from "../ai/_core/guardrails";

const root = join(__dirname, "../..");
const read = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));

// ─── PR-2 content: TR lookalike scenarios ────────────────────────────────────
describe("PS-TIER2 content — TR lookalike scenarios (toward 500)", () => {
  const templates: TrTemplate[] = read("server/trLookalikeTemplates.json");
  it("has grown well past the original 102 and all are Turkish", () => {
    expect(templates.length).toBeGreaterThanOrEqual(300);
    expect(templates.every((t) => t.language === "tr")).toBe(true);
  });
  it("EVERY template passes schema + lookalike-only validation (no real brand, visible copy + hrefs)", () => {
    const bad: string[] = [];
    for (const t of templates) {
      const issue = validateTemplate(t);
      if (issue) bad.push(t.name + ": " + issue.reason + (issue.brands ? " [" + issue.brands.join(",") + "]" : ""));
    }
    expect(bad, bad.slice(0, 10).join(" | ")).toEqual([]);
  });
  it("subjects are unique (deduped)", () => {
    const keys = templates.map((t) => subjectKey(t.subject));
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("covers the varied tender categories", () => {
    const tags = new Set(templates.flatMap((t) => t.tags));
    for (const c of ["kargo", "banka-benzeri", "e-devlet-benzeri", "kurumsal-bt", "ik", "fatura-odeme", "bulut-depolama", "sosyal-medya", "kurumsal-duyuru"]) {
      expect(tags.has(c), "missing category " + c).toBe(true);
    }
  });
});

// ─── PR-2 content: TR exams ──────────────────────────────────────────────────
describe("PS-TIER2 content — TR exams (toward 50)", () => {
  const exams: any[] = read("server/seed_exams_tr.json");
  it("has ~50 exam sets, each with 5 valid questions in the quiz schema", () => {
    expect(exams.length).toBeGreaterThanOrEqual(50);
    for (const e of exams) {
      expect(e.language).toBe("tr");
      expect(Array.isArray(e.questions)).toBe(true);
      expect(e.questions.length).toBe(5);
      for (const q of e.questions) {
        expect(typeof q.id).toBe("string");
        expect(q.question.length).toBeGreaterThan(8);
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.explanation.length).toBeGreaterThan(8);
      }
    }
  });
  it("no exam question references a real brand", () => {
    for (const e of exams) {
      const text = e.questions.flatMap((q: any) => [q.question, ...q.options, q.explanation]).join("\n");
      expect(scanForRealBrands(text), e.title).toEqual([]);
    }
  });
  it("the 50 exam sets are distinct question-combinations", () => {
    const combos = exams.map((e) => e.questions.map((q: any) => q.question).sort().join("|"));
    expect(new Set(combos).size).toBe(exams.length);
  });
});

// ─── PR-2 content: TR training modules ───────────────────────────────────────
describe("PS-TIER2 content — TR training modules", () => {
  const mods: any[] = read("server/seed_modules_tr.json");
  it("expanded set, all Turkish markdown, no fabricated video-file references", () => {
    expect(mods.length).toBeGreaterThanOrEqual(30);
    for (const m of mods) {
      expect(m.language).toBe("tr");
      expect(typeof m.content).toBe("string");
      expect(m.content.length).toBeGreaterThan(50);
      expect(m.content.toLowerCase()).not.toMatch(/\.mp4|<video|youtube\.com|vimeo\.com/);
    }
  });
  it("the NEW modules added in this pass reference no real brand (education that names a vendor is fine in older modules; the lookalike guardrail targets lures)", () => {
    for (const m of mods.filter((x) => x.sortOrder >= 20)) {
      expect(scanForRealBrands([m.title, m.description, m.content].join("\n")), m.title).toEqual([]);
    }
  });
  it("sortOrder values are unique", () => {
    const s = mods.map((m) => m.sortOrder);
    expect(new Set(s).size).toBe(s.length);
  });
});

// ─── PR-2 content: TR posters ────────────────────────────────────────────────
describe("PS-TIER2 content — TR awareness posters (starter set)", () => {
  const dir = join(root, "client/public/posters/tr");
  const files = readdirSync(dir).filter((f) => f.endsWith(".html") && f !== "index.html");
  it("ships a starter set of ~10-15 self-contained printable posters", () => {
    expect(files.length).toBeGreaterThanOrEqual(10);
    expect(files.length).toBeLessThanOrEqual(20);
  });
  it("each poster is self-contained (no external script/img/link) and brand-clean", () => {
    for (const f of files) {
      const html = readFileSync(join(dir, f), "utf8");
      expect(html).toContain("<!DOCTYPE html>");
      expect(html).not.toMatch(/<script/i);
      expect(html).not.toMatch(/<img\b/i);
      expect(html).not.toMatch(/<link\b/i);
      const visible = html.replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
      expect(scanForRealBrands(visible), f).toEqual([]);
    }
  });
});
