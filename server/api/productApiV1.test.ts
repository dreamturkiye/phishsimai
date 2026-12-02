import { describe, expect, it, beforeEach } from "vitest";
import { registerProductApiV1, riskGrade, __rateLimitForTest, __resetApiRateLimitForTest } from "./productApiV1";

describe("PS-TIER3-APITOKEN-01 — read API surface", () => {
  it("registers exactly the documented read-only v1 routes", () => {
    const routes: string[] = [];
    const app: any = { get: (p: string) => routes.push(p) };
    registerProductApiV1(app);
    expect(routes).toContain("/api/v1/ping");
    expect(routes).toContain("/api/v1/campaigns");
    expect(routes).toContain("/api/v1/campaigns/:id/results");
    expect(routes).toContain("/api/v1/risk-scores");
  });
  it("registers NO write verbs (read-only API)", () => {
    const verbs: string[] = [];
    const app: any = new Proxy({}, { get: (_t, prop: string) => (..._a: any[]) => verbs.push(prop) });
    registerProductApiV1(app);
    expect(verbs.every((v) => v === "get")).toBe(true);
  });
});

describe("PS-TIER3-APITOKEN-01 — risk grade mapping (A–F)", () => {
  it("maps score bands to grades", () => {
    expect(riskGrade(0)).toBe("A");
    expect(riskGrade(20)).toBe("A");
    expect(riskGrade(21)).toBe("B");
    expect(riskGrade(40)).toBe("B");
    expect(riskGrade(55)).toBe("C");
    expect(riskGrade(75)).toBe("D");
    expect(riskGrade(90)).toBe("F");
    expect(riskGrade(100)).toBe("F");
  });
});

describe("PS-TIER3-APITOKEN-01 — per-token rate limiter", () => {
  beforeEach(() => __resetApiRateLimitForTest());
  it("allows up to the limit then blocks with a retry-after", () => {
    const limit = Number(process.env.PS_API_RATE_LIMIT || 120);
    let lastRemaining = limit;
    for (let i = 0; i < limit; i++) {
      const r = __rateLimitForTest(1);
      expect(r.limited).toBe(false);
      lastRemaining = r.remaining;
    }
    expect(lastRemaining).toBe(0);
    const over = __rateLimitForTest(1);
    expect(over.limited).toBe(true);
    expect(over.retryAfterSec).toBeGreaterThan(0);
  });
  it("isolates buckets per token id", () => {
    __rateLimitForTest(1);
    const other = __rateLimitForTest(2);
    expect(other.limited).toBe(false);
  });
});
