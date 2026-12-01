import { describe, it, expect } from "vitest";
import { computeRiskScore, selectTopRisk, type RiskSignals } from "./riskEngine";

const base: RiskSignals = {
  sent: 0, opened: 0, clicked: 0, submitted: 0, reported: 0, trainingCompleted: 0, daysSinceLastClick: null,
};

describe("computeRiskScore (PS-AI-CORE-01)", () => {
  it("returns a neutral 50 / 0.5 when there is no history (honest unknown, not a clean 0)", () => {
    const r = computeRiskScore({ ...base });
    expect(r.riskScore).toBe(50);
    expect(r.predictedClickProbability).toBe(0.5);
  });

  it("keeps score and probability within bounds", () => {
    const r = computeRiskScore({ ...base, sent: 10, clicked: 10, submitted: 10, daysSinceLastClick: 0 });
    expect(r.riskScore).toBeGreaterThanOrEqual(0);
    expect(r.riskScore).toBeLessThanOrEqual(100);
    expect(r.predictedClickProbability).toBeGreaterThanOrEqual(0.02);
    expect(r.predictedClickProbability).toBeLessThanOrEqual(0.98);
  });

  it("credential submission raises risk above a click-only history", () => {
    const clickOnly = computeRiskScore({ ...base, sent: 10, clicked: 5, daysSinceLastClick: 10 });
    const alsoSubmits = computeRiskScore({ ...base, sent: 10, clicked: 5, submitted: 5, daysSinceLastClick: 10 });
    expect(alsoSubmits.riskScore).toBeGreaterThan(clickOnly.riskScore);
  });

  it("reporting suspicious emails lowers risk (protective behavior)", () => {
    const noReport = computeRiskScore({ ...base, sent: 10, clicked: 4 });
    const reports = computeRiskScore({ ...base, sent: 10, clicked: 4, reported: 6 });
    expect(reports.riskScore).toBeLessThan(noReport.riskScore);
  });

  it("a recent click scores higher than an old one", () => {
    const recent = computeRiskScore({ ...base, sent: 10, clicked: 3, daysSinceLastClick: 1 });
    const old = computeRiskScore({ ...base, sent: 10, clicked: 3, daysSinceLastClick: 120 });
    expect(recent.riskScore).toBeGreaterThanOrEqual(old.riskScore);
  });

  it("writes a Turkish rationale when language is tr", () => {
    const r = computeRiskScore({ ...base, sent: 5, clicked: 3, submitted: 2, daysSinceLastClick: 2 }, "tr");
    expect(r.rationale.join(" ")).toMatch(/[çğıöşü]|skor|oran/i);
  });
});

describe("selectTopRisk", () => {
  it("picks the top 20% by risk, at least one", () => {
    const profiles = Array.from({ length: 10 }, (_, i) => ({ riskScore: i * 10 }));
    const top = selectTopRisk(profiles, 0.2);
    expect(top).toHaveLength(2);
    expect(top[0].riskScore).toBe(90);
    expect(top[1].riskScore).toBe(80);
  });

  it("returns at least one when a small set exists", () => {
    expect(selectTopRisk([{ riskScore: 42 }], 0.2)).toHaveLength(1);
    expect(selectTopRisk([], 0.2)).toHaveLength(0);
  });
});
