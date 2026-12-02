import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// PS-TIER3-RECYCLE-01 — soft-delete is a structural guarantee: the ordinary delete mutations must
// soft-delete (row goes to the Çöp Kutusu), the list queries must hide soft-deleted rows, and a
// hard PURGE must stay admin-gated. No DB needed — assert it from source.
const read = (p: string) => readFileSync(join(__dirname, p), "utf8");

describe("PS-TIER3-RECYCLE-01 — recycle bin wiring", () => {
  const routers = read("routers.ts");
  const db = read("db.ts");

  it("the ordinary delete mutations soft-delete, not hard-delete", () => {
    expect(routers).toContain("softDeleteTarget(input.targetId, input.orgId, ctx.user.id)");
    expect(routers).toContain("softDeleteTemplate(input.templateId, input.orgId, ctx.user.id)");
    expect(routers).toContain("softDeleteCampaign(input.campaignId, input.orgId, ctx.user.id)");
  });

  it("list queries exclude soft-deleted rows", () => {
    expect(db).toContain("isNull(targets.deletedAt)");
    expect(db).toContain("isNull(campaigns.deletedAt)");
    expect(db).toContain("isNull(templates.deletedAt)");
  });

  it("the recycle bin exposes list/restore and an admin-gated purge (hard delete)", () => {
    expect(routers).toContain("recycleBin: router({");
    // purge requires admin (requireOrgMember(..., true)) and calls the HARD delete functions
    const purge = routers.slice(routers.indexOf("purge: protectedProcedure"), routers.indexOf("purge: protectedProcedure") + 500);
    expect(purge).toContain("requireOrgMember(input.orgId, ctx.user.id, true)");
    expect(purge).toMatch(/deleteCampaign|deleteTarget|deleteTemplate/);
  });
});
