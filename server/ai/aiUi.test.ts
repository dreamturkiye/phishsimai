// PS-AI-UI + PS-AI-AUTOPILOT — contract tests for the in-app AI screens and the Autopilot layer.
// Source-level guards (the client has no DOM test runner here) + unit tests for the pure rails.
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { EN, TR } from "../../client/src/i18n/catalog";
import { checkSendRails, POSTURE_DEFAULTS, defaultSettings } from "./autopilot/autopilot";
import { renderMomentHtml } from "./autopilot/events";
import { scrubPayload } from "./_core/auditLog";
import { MAX_OUTPUT_TOKENS } from "./_core/context";

const root = join(__dirname, "../..");
const read = (f: string) => readFileSync(join(root, f), "utf8");

const ROUTES = ["/ai/autopilot", "/ai/campaign-builder", "/ai/risk", "/ai/orchestrator", "/ai/micro-training", "/ai/report-to-sim", "/ai/vishing"];
const PAGES = ["AiAutopilot", "AiCampaignBuilder", "AiRisk", "AiOrchestrator", "AiMicroTraining", "AiReportToSim", "AiVishing"];

describe("routes + pages (smoke)", () => {
  const app = read("client/src/App.tsx");
  it("every AI route is registered and its page exists and exports a component", () => {
    for (const r of ROUTES) expect(app, r).toContain(`<Route path="${r}" component={`);
    for (const p of PAGES) {
      const f = `client/src/pages/${p}.tsx`;
      expect(existsSync(join(root, f)), f).toBe(true);
      const src = read(f);
      expect(src).toContain(`export default function ${p}(`);
      expect(src).toContain("<AppLayout"); // inside the authed shell
      expect(src).toContain("useActiveOrg"); // org-scoped like Campaigns/Dashboard
    }
  });
  it("every page leads with did/doing/next and uses only catalog strings", () => {
    for (const p of PAGES) {
      const src = read(`client/src/pages/${p}.tsx`);
      expect(src, p).toContain("<DidDoingNext");
      expect(src, p).toContain("useT()");
    }
  });
});

describe("catalog EN/TR parity for the AI namespace", () => {
  const aiKeys = Object.keys(EN).filter((k) => k.startsWith("ai.") || k.startsWith("nav.ai") || k.startsWith("dashboard.ap"));
  it("has the namespace and identical key sets", () => {
    expect(aiKeys.length).toBeGreaterThan(300);
    for (const k of aiKeys) expect(k in TR, `TR missing ${k}`).toBe(true);
  });
  it("TR is real Turkish (differs from EN except shared tokens; carries ç ğ ı İ ö ş ü)", () => {
    const same = aiKeys.filter((k) => TR[k] === EN[k] && !/^(SMS|\d|—|\{)/.test(EN[k]) && EN[k].length > 3);
    expect(same, same.join(",")).toEqual(["ai.risk.bandHighHint", "ai.risk.bandMediumHint", "ai.risk.bandLowHint"].filter((k) => same.includes(k)));
    const joined = aiKeys.map((k) => TR[k]).join(" ");
    for (const ch of ["ç", "ğ", "ı", "İ", "ö", "ş", "ü"]) expect(joined).toContain(ch);
    expect(TR["nav.ai"]).toBe("Yapay Zekâ");
    expect(TR["nav.aiAutopilot"]).toBe("Yapay Zekâ Otopilot");
    expect(TR["ai.autopilot.pauseBtn"]).toContain("acil durdurma");
    expect(TR["ai.risk.export"]).not.toMatch(/sertifika/i); // evidence, never "certified"
    expect(EN["ai.risk.export"]).not.toMatch(/certif/i);
  });
  it("every t() key used by the AI pages exists in EN", () => {
    const files = [...PAGES.map((p) => `client/src/pages/${p}.tsx`), "client/src/components/ai/AiKit.tsx", "client/src/pages/Dashboard.tsx"];
    const dyn = /^(ai\.(actor|cap|channel|diff|event|planStatus|posture|attack|factor)|ai\.mt\.trigger|ai\.r2s\.status|ai\.vish\.status)\./;
    for (const f of files) {
      const src = read(f);
      const keys = Array.from(src.matchAll(/t\(\s*"((?:ai|nav|dashboard)\.[A-Za-z0-9_.]+)"/g)).map((m) => m[1]);
      for (const k of keys) if (!dyn.test(k)) expect(k in EN, `${f}: ${k}`).toBe(true);
    }
    for (const k of ["autopilot", "admin", "system"]) expect(`ai.actor.${k}` in EN).toBe(true);
    for (const k of ["planned", "enqueued", "launching", "launched", "awaiting_approval", "skipped"]) expect(`ai.planStatus.${k}` in EN).toBe(true);
    for (const k of ["draft", "script_ready", "audio_ready", "awaiting_approval", "approved", "rejected", "failed"]) expect(`ai.vish.status.${k}` in EN).toBe(true);
    for (const k of ["gentle", "standard", "aggressive"]) { expect(`ai.posture.${k}` in EN).toBe(true); expect(`ai.posture.${k}Desc` in EN).toBe(true); }
  });
});

describe("navigation", () => {
  const layout = read("client/src/components/AppLayout.tsx");
  it("PS-NAV-01 intact: Campaigns is the first nav item, Dashboard second, then the AI group", () => {
    const i = layout.indexOf("const navItems: NavItem[] = [");
    const body = layout.slice(i);
    const first = body.indexOf('label: "nav.campaigns"');
    const second = body.indexOf('label: "nav.dashboard"');
    const ai = body.indexOf('label: "nav.ai"');
    const phishing = body.indexOf('label: "nav.phishing"');
    expect(first).toBeGreaterThan(-1);
    expect(first).toBeLessThan(second);
    expect(second).toBeLessThan(ai);
    expect(ai).toBeLessThan(phishing);
  });
  it("the AI group has one child per screen", () => {
    for (const r of ROUTES) expect(layout).toContain(`href: "${r}"`);
    for (const k of ["nav.aiAutopilot", "nav.aiBuilder", "nav.aiRisk", "nav.aiOrchestrator", "nav.aiMicroTraining", "nav.aiReportToSim", "nav.aiVishing"]) {
      expect(layout).toContain(`label: "${k}"`);
      expect(k in EN && k in TR).toBe(true);
    }
  });
});

describe("Mia knows the AI screens", () => {
  const mia = read("server/mia/miaChat.ts");
  const widget = read("client/src/components/MiaWidget.tsx");
  it("PAGE_GUIDES include every AI route", () => {
    for (const r of ROUTES) expect(mia).toContain(`'${r}':`);
  });
  it("the TR directive names the Turkish AI menu names from the catalog (no English /paths for TR users)", () => {
    for (const k of ["nav.ai", "nav.aiAutopilot", "nav.aiBuilder", "nav.aiRisk", "nav.aiOrchestrator", "nav.aiMicroTraining", "nav.aiReportToSim", "nav.aiVishing"]) {
      expect(mia, k).toContain(TR[k]);
    }
    for (const r of ROUTES) expect(widget, r).toContain(`'${r}':`);
    expect(widget).toContain("'/ai/autopilot': 'Yapay Zekâ Otopilot'");
  });
});

describe("vishing UI never offers unenrolled targets (contract)", () => {
  it("the picker is fed by the enrolled-only endpoint and never by the raw target list", () => {
    const src = read("client/src/pages/AiVishing.tsx");
    expect(src).toContain("useEnrolledTargets(");
    expect(src).not.toContain("trpc.targets.list");
  });
  it("the server re-checks enrollment on generate and on autonomous preparation", () => {
    const vish = read("server/ai/vishing/vishing.ts");
    expect(vish).toContain("assertVishingTargetEnrolled(req.orgId, req.targetId)");
    const exec = read("server/ai/autopilot/executor.ts");
    expect(exec).toContain("enrolledTargets(orgId)");
    expect(exec).toContain('vishingRequiresApproval ? "awaiting_approval" : "approved"');
  });
  it("/api/ai/targets/enrolled is mounted", () => {
    expect(read("server/ai/http.ts")).toContain('app.get("/api/ai/targets/enrolled"');
  });
});

describe("Autopilot safety rails (pure)", () => {
  const settings = { ...defaultSettings(1), enabled: true };
  const target = { id: 7, email: "ayse@acme.com", isActive: true };
  it("kill switch: nothing is allowed when Autopilot is off", async () => {
    const v = await checkSendRails({ ...settings, enabled: false }, target, ["acme.com"], { today: 0, week: 0 });
    expect(v.allowed).toBe(false); expect(v.code).toBe("autopilot_off");
  });
  it("consent: an unenrolled domain or inactive employee is refused with a bilingual reason", async () => {
    const v = await checkSendRails(settings, target, ["other.com"], { today: 0, week: 0 });
    expect(v.allowed).toBe(false); expect(v.code).toBe("not_enrolled");
    expect(v.reason.tr).toMatch(/onay kapısı/); expect(v.reason.en).toMatch(/consent gate/);
    const w = await checkSendRails(settings, { ...target, isActive: false }, ["acme.com"], { today: 0, week: 0 });
    expect(w.code).toBe("inactive");
  });
  it("caps: daily then weekly", async () => {
    expect((await checkSendRails(settings, target, ["acme.com"], { today: settings.dailyCap, week: 0 })).code).toBe("daily_cap");
    expect((await checkSendRails(settings, target, ["acme.com"], { today: 0, week: settings.weeklyCap })).code).toBe("weekly_cap");
  });
  it("allows an enrolled, active employee inside the caps (no DB → no cooldown history)", async () => {
    const v = await checkSendRails(settings, target, ["acme.com"], { today: 1, week: 5 });
    expect(v.allowed).toBe(true);
  });
  it("postures are presets with sane ordering", () => {
    expect(POSTURE_DEFAULTS.gentle.dailyCap).toBeLessThan(POSTURE_DEFAULTS.standard.dailyCap);
    expect(POSTURE_DEFAULTS.standard.dailyCap).toBeLessThan(POSTURE_DEFAULTS.aggressive.dailyCap);
    expect(POSTURE_DEFAULTS.gentle.cooldownDays).toBeGreaterThan(POSTURE_DEFAULTS.aggressive.cooldownDays);
    expect(defaultSettings(1).vishingRequiresApproval).toBe(true); // safety default ON
    expect(defaultSettings(1).enabled).toBe(false);               // opt-in, never on by default
  });
});

describe("Autopilot structure (no runaway, one launch core, idempotent)", () => {
  it("events never launch: click → plan only; execution happens in runs", () => {
    const ev = read("server/ai/autopilot/events.ts");
    expect(ev).not.toContain("executePlans(");
    expect(ev).not.toContain("launchCampaign(");
    expect(ev).toContain("onRiskChange(");
  });
  it("the executor claims plans with a status CAS before launching and re-reads the switch", () => {
    const ex = read("server/ai/autopilot/executor.ts");
    expect(ex).toContain('inArray(adaptiveCampaigns.status, ["planned", "enqueued"])');
    expect(ex).toContain('.set({ status: "launching" })');
    expect(ex).toContain("if (!settings.enabled) return summary;");
    expect(ex.indexOf("if (!settings.enabled) return summary;")).toBeLessThan(ex.indexOf("await bootstrapBaseline(orgId"));
    expect(ex).toContain('loginPageBrand: "generic_it"'); // lookalike-only applies to the login skin too
  });
  it("all autonomous sends go through launchCampaign (the gated core)", () => {
    for (const f of ["server/ai/autopilot/executor.ts", "server/ai/campaign-builder/createFromBuilt.ts", "server/scheduledHandlers.ts"]) {
      const s = read(f);
      expect(s, f).toContain("launchCampaign(");
      expect(s, f).not.toContain("sendCampaignEmail(");
      expect(s, f).not.toContain("createCampaignResult(");
    }
  });
  it("the LLM core clamps tokens and charges the per-org budget before calling a provider", () => {
    const ctx = read("server/ai/_core/context.ts");
    expect(MAX_OUTPUT_TOKENS).toBeLessThanOrEqual(2400);
    expect(ctx.indexOf("await chargeAiCall(opts.orgId, maxTokens)")).toBeLessThan(ctx.indexOf("await llmComplete("));
    expect(ctx).toContain("withRetry(");
    for (const f of ["campaign-builder/campaignBuilder.ts", "micro-training/microTraining.ts", "report-to-sim/reportToSim.ts", "vishing/vishing.ts"]) {
      expect(read(`server/ai/${f}`), f).toMatch(/orgId: (ctx|req)\.orgId/);
    }
  });
  it("the orchestrator daily cron still exists exactly once", () => {
    const crons = JSON.parse(read("vercel.json")).crons as Array<{ path: string; schedule: string }>;
    expect(crons.filter((c) => c.path.includes("/api/ai/orchestrator/tick"))).toHaveLength(1);
  });
});

describe("audit log hygiene", () => {
  it("scrubs credential-shaped and content keys from payloads", () => {
    const p = scrubPayload({ password: "x", credentialValue: "y", emailHtml: "<b>", scriptText: "hi", campaignId: 4, tags: ["a"], note: "n".repeat(500) });
    expect(p).not.toHaveProperty("password");
    expect(p).not.toHaveProperty("credentialValue");
    expect(p).not.toHaveProperty("emailHtml");
    expect(p).not.toHaveProperty("scriptText");
    expect(p.campaignId).toBe(4);
    expect((p.note as string).length).toBe(300);
  });
  it("micro-training landing render escapes HTML and keeps the structure", () => {
    const html = renderMomentHtml({
      id: 1, orgId: 1, targetId: 1, campaignResultId: 1, trigger: "click", language: "tr", cuesMissed: ["<img src=x onerror=alert(1)>"],
      title: "Başlık <script>", bodyMarkdown: "# Ne oldu\n- **Gönderen** adresi\n- Bağlantı alanı\n\nParagraf `kod`", estimatedSeconds: 75,
      deliveredAt: new Date(), acknowledgedAt: null, createdAt: new Date(),
    } as any);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
    expect(html).toContain("<strong>Gönderen</strong>");
    expect(html).toContain("Size özel mikro eğitim");
  });
});
