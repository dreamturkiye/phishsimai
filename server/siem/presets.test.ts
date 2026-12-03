import { describe, expect, it } from "vitest";
import { SIEM_PRESETS, SIEM_PRESET_IDS, getSiemPreset, isSiemVendor, siemPresetsByGroup } from "@shared/siemPresets";

describe("PS-SIEM-PRESETS-01 — registry integrity", () => {
  it("has 10 global, 4 Türkiye and 1 custom preset", () => {
    const g = siemPresetsByGroup();
    expect(g.global.length).toBe(10);
    expect(g.turkey.length).toBe(4);
    expect(g.custom.length).toBe(1);
    expect(g.custom[0].id).toBe("custom");
  });
  it("ids are unique and stable", () => {
    expect(new Set(SIEM_PRESET_IDS).size).toBe(SIEM_PRESETS.length);
  });
  it("every preset is json or cef and carries EN + TR hints", () => {
    for (const p of SIEM_PRESETS) {
      expect(["json", "cef"]).toContain(p.format);
      expect(p.hint.en.length).toBeGreaterThan(0);
      expect(p.hint.tr.length).toBeGreaterThan(0);
    }
  });
  it("Splunk HEC is the only framed preset; QRadar + ArcSight default to CEF", () => {
    expect(SIEM_PRESETS.filter((p) => p.framed).map((p) => p.id)).toEqual(["splunk-hec"]);
    expect(getSiemPreset("ibm-qradar")?.format).toBe("cef");
    expect(getSiemPreset("opentext-arcsight")?.format).toBe("cef");
  });
  it("the named global + Türkiye vendors are present", () => {
    for (const id of ["splunk-hec", "microsoft-sentinel", "ibm-qradar", "opentext-arcsight", "elastic-security", "sumo-logic", "google-secops", "securonix", "exabeam", "rapid7-insightidr", "logsign", "crypttech-cryptolog", "anet-surelog", "natek"]) {
      expect(isSiemVendor(id), id).toBe(true);
    }
  });
  it("isSiemVendor rejects unknown ids and null", () => {
    expect(isSiemVendor("not-a-siem")).toBe(false);
    expect(isSiemVendor(null)).toBe(false);
  });
});
