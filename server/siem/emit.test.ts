import { describe, expect, it } from "vitest";
import { formatCef, formatJson, buildSiemBody, buildVendorBody, formatSplunkHec, type SiemEvent } from "./emit";

const base: SiemEvent = {
  type: "credential", orgId: 12, at: "2026-12-02T10:00:00.000Z",
  campaignId: 5, targetId: 88, targetEmail: "alice@corp.com", campaignName: "Q4 Payroll",
  srcIp: "203.0.113.9", userAgent: "Mozilla/5.0",
};

describe("PS-TIER3-SIEM-01 — CEF formatting", () => {
  it("emits a well-formed CEF:0 header with vendor/product/signature/severity", () => {
    const line = formatCef(base);
    expect(line.startsWith("CEF:0|PhishSim AI|PhishSim|1.0|phishsim.credential|")).toBe(true);
    const header = line.split("|").slice(0, 7);
    expect(header[4]).toBe("phishsim.credential");
    expect(header[6]).toBe("9"); // credential submit severity
  });
  it("includes the extension key=value fields", () => {
    const line = formatCef(base);
    expect(line).toContain("duser=alice@corp.com");
    expect(line).toContain("src=203.0.113.9");
    expect(line).toContain("cs1=Q4 Payroll");
    expect(line).toContain("rt=2026-12-02T10:00:00.000Z");
  });
  it("escapes extension equals signs (CEF spec) and leaves pipes unescaped in extension values", () => {
    const line = formatCef({ ...base, campaignName: "A|B", targetEmail: "x=y@corp.com" });
    // In CEF, '=' must be escaped in extension VALUES; '|' is only special in the header.
    expect(line).toContain("duser=x\\=y@corp.com");
    expect(line).toContain("cs1=A|B");
  });
  it("severity reflects the event type", () => {
    expect(formatCef({ ...base, type: "sent" }).split("|")[6]).toBe("2");
    expect(formatCef({ ...base, type: "report" }).split("|")[6]).toBe("1");
    expect(formatCef({ ...base, type: "click" }).split("|")[6]).toBe("6");
  });
});

describe("PS-TIER3-SIEM-01 — JSON formatting", () => {
  it("is valid JSON with the documented fields and NO credential value", () => {
    const o = JSON.parse(formatJson(base));
    expect(o.vendor).toBe("PhishSim AI");
    expect(o.event).toBe("credential");
    expect(o.orgId).toBe(12);
    expect(o.user).toBe("alice@corp.com");
    // The schema never carries a credential value field.
    expect(JSON.stringify(o)).not.toMatch(/password|credentialValue|secret/i);
  });
});

describe("PS-TIER3-SIEM-01 — body/content-type switch", () => {
  it("cef → text/plain, json (default) → application/json", () => {
    expect(buildSiemBody("cef", base).contentType).toBe("text/plain; charset=utf-8");
    expect(buildSiemBody("json", base).contentType).toBe("application/json");
    expect(buildSiemBody("anything-else", base).contentType).toBe("application/json");
  });
});

describe("PS-SIEM-PRESETS-01 — vendor-aware framing", () => {
  it("Splunk HEC wraps the event in {event, sourcetype, source, time(epoch-s)}", () => {
    const o = JSON.parse(formatSplunkHec(base));
    expect(o.sourcetype).toBe("phishsim:credential");
    expect(o.source).toBe("PhishSim AI");
    expect(o.time).toBe(Math.floor(Date.parse(base.at) / 1000));
    // The inner event carries the generic JSON payload, NO credential value.
    expect(o.event.event).toBe("credential");
    expect(o.event.user).toBe("alice@corp.com");
    expect(JSON.stringify(o)).not.toMatch(/password|credentialValue|secret/i);
  });
  it("buildVendorBody('splunk-hec') uses the HEC envelope, application/json", () => {
    const { body, contentType } = buildVendorBody("splunk-hec", "json", base);
    expect(contentType).toBe("application/json");
    expect(JSON.parse(body).sourcetype).toBe("phishsim:credential");
  });
  it("buildVendorBody falls back to the generic path for other / null vendors", () => {
    // QRadar/ArcSight preset sets format=cef → generic CEF line.
    expect(buildVendorBody("ibm-qradar", "cef", base).body.startsWith("CEF:0|")).toBe(true);
    // A JSON vendor with no special framing → generic JSON.
    expect(buildVendorBody("microsoft-sentinel", "json", base).body).toBe(formatJson(base));
    expect(buildVendorBody(null, "json", base).body).toBe(formatJson(base));
  });
});
