import { describe, expect, it } from "vitest";
import { gradeFromScore, gradeFromRisk, gradeAccent, gradeLabel } from "./grading";

describe("PS-TIER3-GRADING-01 — A–F mapping", () => {
  it("performance grade: higher is better", () => {
    expect(gradeFromScore(100)).toBe("A");
    expect(gradeFromScore(90)).toBe("A");
    expect(gradeFromScore(89)).toBe("B");
    expect(gradeFromScore(80)).toBe("B");
    expect(gradeFromScore(75)).toBe("C");
    expect(gradeFromScore(65)).toBe("D");
    expect(gradeFromScore(59)).toBe("F");
    expect(gradeFromScore(0)).toBe("F");
  });
  it("risk grade: lower is better (inverse)", () => {
    expect(gradeFromRisk(0)).toBe("A");
    expect(gradeFromRisk(20)).toBe("A");
    expect(gradeFromRisk(21)).toBe("B");
    expect(gradeFromRisk(60)).toBe("C");
    expect(gradeFromRisk(80)).toBe("D");
    expect(gradeFromRisk(81)).toBe("F");
    expect(gradeFromRisk(100)).toBe("F");
  });
  it("handles non-finite input safely", () => {
    expect(gradeFromScore(NaN)).toBe("F");
    expect(gradeFromRisk(NaN)).toBe("F");
  });
  it("accent + bilingual label for each grade", () => {
    for (const g of ["A", "B", "C", "D", "F"] as const) {
      expect(gradeAccent(g)).toMatch(/^#[0-9a-f]{6}$/i);
      expect(gradeLabel(g, "en").length).toBeGreaterThan(0);
      expect(gradeLabel(g, "tr").length).toBeGreaterThan(0);
    }
    // Turkish label carries a Turkish character where expected.
    expect(gradeLabel("A", "tr")).toBe("Çok iyi");
  });
});
