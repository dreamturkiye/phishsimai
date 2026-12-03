import { describe, expect, it, vi, beforeEach } from "vitest";

// PS-MSP-WL-01 — the brand resolver must NEVER yield a blank or broken brand: on any DB trouble it
// degrades to the org's own logo (if any) and the "PhishSim AI" vendor name. These two no-DB paths
// are the honesty-critical contract; the per-client/MSP precedence over a live DB is exercised
// end-to-end by the certificate + insurance-pack rendering tests.
const getDb = vi.fn();
const getOrgById = vi.fn();
vi.mock("../db", () => ({ getDb: () => getDb(), getOrgById: (id: number) => getOrgById(id) }));

import { resolveOrgBrand, DEFAULT_BRAND_NAME } from "./brand";

describe("PS-MSP-WL-01 resolveOrgBrand — never blank, never broken", () => {
  beforeEach(() => { getDb.mockReset(); getOrgById.mockReset(); });

  it("falls back to the vendor brand when there is no DB and no org logo", async () => {
    getDb.mockResolvedValue(null);
    getOrgById.mockResolvedValue(undefined);
    const b = await resolveOrgBrand(1);
    expect(b.brandName).toBe(DEFAULT_BRAND_NAME);
    expect(b.isDefault).toBe(true);
    expect(b.logoUrl).toBeNull();
  });

  it("uses the org's own logo as the mark while keeping the vendor name when nothing white-labels it", async () => {
    getDb.mockResolvedValue(null);
    getOrgById.mockResolvedValue({ id: 1, logoUrl: "https://acme.example/logo.png" });
    const b = await resolveOrgBrand(1);
    expect(b.brandName).toBe(DEFAULT_BRAND_NAME);
    expect(b.isDefault).toBe(true);
    expect(b.logoUrl).toBe("https://acme.example/logo.png");
  });

  it("never throws if the DB lookup blows up — degrades to the vendor brand", async () => {
    getDb.mockRejectedValue(new Error("db down"));
    getOrgById.mockRejectedValue(new Error("db down"));
    const b = await resolveOrgBrand(1);
    expect(b.brandName).toBe(DEFAULT_BRAND_NAME);
    expect(b.isDefault).toBe(true);
  });
});
