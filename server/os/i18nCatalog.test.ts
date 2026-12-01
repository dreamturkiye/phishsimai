import { describe, expect, it } from "vitest";
import { EN, TR } from "../../client/src/i18n/catalog";
import { resolveLocale } from "../../client/src/i18n";

// PS-I18N-01: guard the catalog and the locale logic.
const placeholders = (s: string) => (s.match(/\{(\w+)\}/g) ?? []).sort();

describe("PS-I18N-01 — i18n catalog + locale", () => {
  it("TR and EN have the EXACT same key set (no missing keys either way)", () => {
    const en = Object.keys(EN).sort();
    const tr = Object.keys(TR).sort();
    const missingInTr = en.filter((k) => !(k in TR));
    const missingInEn = tr.filter((k) => !(k in EN));
    expect(missingInTr, `missing in TR: ${missingInTr.join(", ")}`).toEqual([]);
    expect(missingInEn, `missing in EN: ${missingInEn.join(", ")}`).toEqual([]);
    expect(tr).toEqual(en);
  });

  it("every value is a non-empty string", () => {
    for (const [k, v] of Object.entries(EN)) expect(typeof v === "string" && v.length > 0, `EN ${k}`).toBe(true);
    for (const [k, v] of Object.entries(TR)) expect(typeof v === "string" && v.length > 0, `TR ${k}`).toBe(true);
  });

  it("TR introduces no interpolation placeholder that EN (the reference the component feeds) lacks", () => {
    for (const k of Object.keys(EN)) {
      const enP = new Set(placeholders(EN[k]));
      for (const p of placeholders(TR[k])) {
        expect(enP.has(p), `TR "${k}" uses ${p} which EN does not provide`).toBe(true);
      }
    }
  });

  it("TR actually differs from EN for translated UI (switch produces Turkish)", () => {
    expect(EN["nav.dashboard"]).toBe("Dashboard");
    expect(TR["nav.dashboard"]).toBe("Panel");
    expect(TR["login.signIn"]).toBe("Giriş Yap");
    // Turkish characters are present and correct where expected.
    expect(TR["nav.templates"]).toBe("Şablonlar");
    expect(TR["nav.training"]).toBe("Eğitim");
  });

  it("locale resolution: explicit choice wins, /tr defaults to tr, else en", () => {
    expect(resolveLocale({ saved: "tr", pathname: "/" })).toBe("tr");
    expect(resolveLocale({ saved: "en", pathname: "/tr" })).toBe("en");
    expect(resolveLocale({ saved: null, pathname: "/tr" })).toBe("tr");
    expect(resolveLocale({ saved: null, pathname: "/tr/anything" })).toBe("tr");
    expect(resolveLocale({ saved: null, pathname: "/dashboard" })).toBe("en");
    expect(resolveLocale({ saved: "garbage", pathname: "/" })).toBe("en");
  });
});
