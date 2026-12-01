import { describe, it, expect } from "vitest";
import { planNextSimulation } from "./orchestrator";

const mk = (riskScore: number, factors: Record<string, number> = {}, language: "en" | "tr" = "en") =>
  ({ riskScore, susceptibilityFactors: factors, language } as const);

describe("planNextSimulation (PS-AI-CORE-03)", () => {
  it("scales difficulty with risk score", () => {
    expect(planNextSimulation(mk(20)).recommendedDifficulty).toBe("easy");
    expect(planNextSimulation(mk(50)).recommendedDifficulty).toBe("medium");
    expect(planNextSimulation(mk(85)).recommendedDifficulty).toBe("hard");
  });

  it("escalates channel with risk: email → sms → vishing", () => {
    expect(planNextSimulation(mk(30)).recommendedChannel).toBe("email");
    expect(planNextSimulation(mk(65)).recommendedChannel).toBe("sms");
    expect(planNextSimulation(mk(85)).recommendedChannel).toBe("vishing");
  });

  it("targets credential_harvest when there is submit history (on an email channel)", () => {
    const p = planNextSimulation(mk(45, { submitRate: 0.3 }));
    expect(p.recommendedChannel).toBe("email");
    expect(p.recommendedAttackType).toBe("credential_harvest");
  });

  it("uses the channel-native attack type (smishing / vishing) at higher risk", () => {
    expect(planNextSimulation(mk(65, { submitRate: 0.3 })).recommendedAttackType).toBe("smishing");
    expect(planNextSimulation(mk(90, { submitRate: 0.3 })).recommendedAttackType).toBe("vishing");
  });

  it("writes the reason in Turkish for a tr profile", () => {
    const p = planNextSimulation(mk(85, { submitRate: 0.2 }, "tr"));
    expect(p.reason).toMatch(/[çğıöşü]|Risk skoru|vishing|SMS/i);
  });
});
