import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { EN, TR } from "../../client/src/i18n/catalog";

// PS-I18N-APP: guards that the authed app pages translated in this pass (OrgSettings, Templates,
// MspPortal, ComplianceCenter + the compliance certificate/report exports) are fully wired to the
// catalog — every catalog-covered string resolves in TR, differs from EN, and the page sources no
// longer carry the hardcoded English they used to.

const pageDir = join(__dirname, "../../client/src/pages");
const read = (f: string) => readFileSync(join(pageDir, f), "utf8");

describe("PS-I18N-APP — authed page translation coverage", () => {
  it("every new namespace has TR values that differ from EN (real Turkish, not a copy)", () => {
    const sample: Record<string, string> = {
      // OrgSettings
      "oset.title": "Kuruluş Ayarları",
      "oset.tab.billing": "Faturalandırma",
      "oset.bill.startTrial": "Ücretsiz Denemeyi Başlat",
      // Templates
      "tpl.title": "Şablon Kütüphanesi",
      "tpl.attack.credential_harvest": "Kimlik Bilgisi Toplama",
      // MspPortal
      "msp.portal": "MSP İş Ortağı Portalı",
      "msp.tabCustomers": "Müşteriler",
      // ComplianceCenter + exports
      "cc.title": "Uyumluluk Merkezi",
      "cc.cert.title": "Uyumluluk Kanıtı Sertifikası",
      "cc.rep.title": "PhishSim AI — Uyumluluk Kanıt Raporu",
    };
    for (const [k, v] of Object.entries(sample)) {
      expect(k in EN, `EN missing ${k}`).toBe(true);
      expect(TR[k], `TR ${k}`).toBe(v);
      expect(TR[k], `TR must differ from EN for ${k}`).not.toBe(EN[k]);
    }
  });

  it("Turkish characters are present and correct across the new namespaces", () => {
    expect(TR["oset.orgDetails"]).toContain("ş"); // Kuruluş Ayrıntıları
    expect(TR["cc.sector.Healthcare"]).toBe("Sağlık"); // ğ, ı
    expect(TR["tpl.industry"]).toBe("Sektör"); // ö
    expect(TR["msp.benefitBranding"]).toContain("ö"); // markaya özel markalama
  });

  it("each translated page imports useT and routes its title/anchor through the catalog", () => {
    const os = read("OrgSettings.tsx");
    expect(os).toContain('from "@/i18n"');
    expect(os).toContain('title={t("oset.title")}');
    expect(os).not.toContain('title="Organization Settings"');

    const tpl = read("Templates.tsx");
    expect(tpl).toContain('from "@/i18n"');
    expect(tpl).toContain('title={t("tpl.title")}');
    expect(tpl).not.toContain('title="Template Library"');

    const msp = read("MspPortal.tsx");
    expect(msp).toContain('from "@/i18n"');
    expect(msp).toContain('{t("msp.portal")}');
    expect(msp).not.toContain(">MSP Partner Portal<");

    const cc = read("ComplianceCenter.tsx");
    expect(cc).toContain('from "@/i18n"');
    expect(cc).toContain('title={t("cc.title")}');
    expect(cc).not.toContain('title="Compliance Center"');
  });

  it("the compliance certificate + report exports render their fixed labels through t()", () => {
    const cc = read("ComplianceCenter.tsx");
    // Certificate template labels
    expect(cc).toContain('t("cc.cert.title")');
    expect(cc).toContain('t("cc.cert.issuedTo")');
    expect(cc).toContain('t("cc.cert.disclaimer")');
    // Report template labels
    expect(cc).toContain('t("cc.rep.title")');
    expect(cc).toContain('t("cc.rep.disclaimer")');
    // <html lang> follows the locale, and dates are tr-TR aware
    expect(cc).toContain('<html lang="${locale}">');
    expect(cc).toContain('locale === "tr" ? "tr-TR" : "en-US"');
    // the old hardcoded English labels are gone
    expect(cc).not.toContain(">Certificate of Compliance Evidence<");
    expect(cc).not.toContain("<h1>PhishSim AI — Compliance Evidence Report</h1>");
  });
});
