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
      "cc.cert.title": "Güvenlik Farkındalığı Programı — Uyum Kanıt Paketi",
      "cc.rep.title": "PhishSim AI — Güvenlik Farkındalığı Programı Uyum Kanıt Paketi",
    };
    for (const [k, v] of Object.entries(sample)) {
      expect(k in EN, `EN missing ${k}`).toBe(true);
      expect(TR[k], `TR ${k}`).toBe(v);
      expect(TR[k], `TR must differ from EN for ${k}`).not.toBe(EN[k]);
    }
  });

  it("Turkish characters are present and correct across the new namespaces", () => {
    expect(TR["oset.orgDetails"]).toContain("ş"); // Kuruluş Ayrıntıları
    expect(TR["cc.cert.title"]).toContain("Kanıt"); // Uyum Kanıt Paketi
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

  it("the TR compliance side uses Turkish frameworks (KVKK / ISO 27001 / BİGR) authored in Turkish", () => {
    const cc = read("ComplianceCenter.tsx");
    // Turkish framework set exists and is locale-selected
    expect(cc).toContain("const FRAMEWORKS_TR");
    expect(cc).toContain("CERT_REGULATORY_LANGUAGE_TR");
    expect(cc).toContain('const frameworks = locale === "tr" ? FRAMEWORKS_TR : FRAMEWORKS');
    expect(cc).toContain('const certLang = locale === "tr" ? CERT_REGULATORY_LANGUAGE_TR : CERT_REGULATORY_LANGUAGE');
    // the three Turkish references are present
    expect(cc).toContain('"KVKK (6698)"');
    expect(cc).toContain('"ISO/IEC 27001:2022"');
    expect(cc).toContain('"BİGR"');
    expect(cc).toContain("Ek A 6.3");
    expect(cc).toContain("Kişisel Veri Güvenliği Rehberi");
    expect(cc).toContain("Siber Güvenlik Başkanlığı");
    // KVKK legal basis framed correctly: meşru menfaat, NOT açık rıza
    expect(cc).toContain("meşru menfaat");
    expect(cc).toContain("hukuki danışmanlık");
  });

  it("the TR compliance content never overclaims certification and drops US framework names", () => {
    const cc = read("ComplianceCenter.tsx");
    // slice out the Turkish blocks (FRAMEWORKS_TR + CERT_REGULATORY_LANGUAGE_TR + the generator)
    const trStart = cc.indexOf("const FRAMEWORKS_TR");
    const trEnd = cc.indexOf("function generateCertificateHTML");
    const trBlock = cc.slice(trStart, trEnd);
    expect(trStart).toBeGreaterThan(0);
    // no "…sertifikalı / sertifikalıdır" overclaim anywhere in the TR framework data
    expect(/sertifikalı/i.test(trBlock)).toBe(false);
    // the non-overclaim verbs are present (supports / produces evidence)
    expect(trBlock).toContain("DESTEKLER");
    expect(trBlock).toContain("kanıt üretir");
    // US framework names must NOT appear in the Turkish framework data
    for (const us of ["HIPAA", "GLBA", "NERC", "CMMC", "DFARS", "NY DFS", "PCI DSS", "FTC", "SOC 2"]) {
      expect(trBlock.includes(us), `TR block must not name US framework ${us}`).toBe(false);
    }
    // TR market banner is KVKK-framed, not the US "5 Legally Mandated" one
    expect(TR["cc.bannerTitle"]).toContain("KVKK");
    expect(TR["cc.bannerBody1"]).not.toContain("HIPAA");
    // TR cert/report reframed as "Uyum Kanıt Paketi", download button no longer says "Sertifika"
    expect(TR["cc.cert.title"]).toContain("Uyum Kanıt Paketi");
    expect(TR["cc.downloadCert"]).not.toContain("Sertifika");
  });

  it("EN/US compliance side is unchanged (US frameworks + English cert labels intact)", () => {
    const cc = read("ComplianceCenter.tsx");
    // US frameworks still defined and still the EN default
    expect(cc).toContain('id: "hipaa"');
    expect(cc).toContain('id: "glba"');
    expect(cc).toContain('name: "CMMC / DFARS"');
    // EN certificate/report strings unchanged byte-for-byte via the catalog
    expect(EN["cc.cert.title"]).toBe("Certificate of Compliance Evidence");
    expect(EN["cc.rep.title"]).toBe("PhishSim AI — Compliance Evidence Report");
    expect(EN["cc.downloadCert"]).toBe("Download Certificate");
    expect(EN["cc.bannerTitle"]).toBe("5 Legally Mandated Frameworks Require Immediate Action");
  });
});
