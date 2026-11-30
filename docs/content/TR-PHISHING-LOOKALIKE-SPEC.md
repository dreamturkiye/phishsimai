# Turkish Phishing Template Library — Lookalike Content Spec

**Owner:** Claude (operator) · **Created:** 2026-11-30 · **Status:** active rule
**Scope:** every Turkish (`language: "tr"`) built-in phishing-simulation template AND every
Turkish template the self-serve AI generator produces.

This is the **rule file** for the Turkish template library. The library lives in
`server/trLookalikeTemplates.json` (shipped: **102 scenarios** — the 100+ target is met). Any
further additions follow this spec exactly. The AI generator (`server/routers.ts` →
`templates.generate`) is wired to the same rule so user-generated Turkish templates stay compliant.

---

## Why "lookalike, not real brand"

PhishSim is simulation-only. Reproducing a real brand's name, logo, trademark, or copied live
creative is a legal and trademark problem and is **forbidden by the product's hard guardrails**.
The *scenario* (what attackers are actually doing in Türkiye right now) may and should be real and
current. The *brand* may never be real.

**ALLOWED:** realistic, current Turkish attack scenarios; invented lookalike brand names; our own
original graphics (CSS/text wordmarks, inline SVG, original art).

**FORBIDDEN:** a real company/bank/government name or logo (Trendyol, Hepsiburada, PTT, Yurtiçi,
Aras, Garanti, Ziraat, İş Bankası, Turkcell, Vodafone, Türk Telekom, e-Devlet, GİB, SGK, …); the
e-Devlet crest or any official seal; a real ad/email copied pixel-for-pixel; any real logo image
URL; real-malware payloads.

## Rules every Turkish template must follow

1. **Invented lookalike brand only.** Use a made-up name that *rhymes with* the category, never a
   real one. Canonical invented brands for this library (extend as needed, keep them obviously
   fictional):
   - Kargo/lojistik: **Hızlı Kargo**, **GümrükHızlı**
   - Banka/ödeme: **Örnek Bank**, **FaturaMatik**, **ÖdeKolay**
   - Devlet-tarzı (fictional, NOT e-Devlet/GİB/SGK): **e-Kamu Geçidi**, **GelirOfisi**
   - Yemek/sadakat/kampanya: **Pizzano**, **Kampanya+**, **LezzetKart**
   - GSM/telekom: **TelNet GSM**
   - E-posta/bulut/işbirliği: **BulutPosta**, **NetHesap**, **DosyaKüre**, **ToplantıKöşk**
   - Kurumsal/İK: **İK Portalı**, **NetHesap İç BT**
2. **Our own graphics.** Header is a CSS/text wordmark (coloured bar + invented name) or inline
   SVG — never an external logo image. No `<img src>` pointing at a real brand asset.
3. **Current and Turkish.** The scenario must be something in-market in Türkiye in 2026, written in
   natural Turkish (Claude writes/polishes the Turkish — the founder's written Turkish is not his
   strength). Use `{{FirstName}}` for personalisation where natural.
4. **The link token.** Every email body includes the literal `{{TRACKING_LINK}}` exactly once as
   the primary action (button/link). The sender substitutes it at send time.
5. **A teaching point.** Each template carries a `learningMoment` (Turkish) naming the one or two
   tells that give the lure away (yanlış alan adı, aciliyet baskısı, beklenmedik ek, IBAN
   değişikliği telefonla teyit edilmeli, vb.).
6. **No real credentials harvested for real.** These are simulations; the landing/report is
   PhishSim's own. Consent/enrollment control (`trg_assert_target_domain_enrolled`) still applies —
   a buyer can only run these against their own verified domain / enrolled employees.

## Scenario catalogue (the 2026 Turkish set)

kargo "gönderiniz teslim edilemedi, adresinizi onaylayın" · sahte IBAN / tedarikçi hesap değişikliği
(BEC) · e-Devlet/vergi-tarzı ceza/ödeme bildirimi (fictional e-Kamu) · banka kart/işlem doğrulama ·
sadakat uygulaması "bedava menü / çeki" · QR kod tuzağı · CEO/patron (yönetici) dolandırıcılığı ·
"hesabınız askıya alındı" · kurumsal e-posta/parola sıfırlama · sahte toplantı daveti · maaş
bordrosu / İK duyurusu · ödenmemiş fatura eki · gümrük ödeme talebi · sahte vergi/KDV iadesi ·
paylaşılan doküman erişimi · GSM fatura / hat kapanma uyarısı. (Sensitive triggers — deprem/afet
bağışı, sağlık kaydı, ölüm haberi — are OUT of scope: realistic but exploitative, we don't ship
them.)

## Row shape (matches `server/seed_templates.json`)

```jsonc
{
  "name": "string (TR)", "subject": "string (TR)", "senderName": "Invented Lookalike Brand",
  "htmlBody": "HTML with inline styles, CSS wordmark header, one {{TRACKING_LINK}}, TR copy",
  "difficulty": "easy|medium|hard", "attackType": "credential_harvest|link_click|attachment|smishing|pretexting",
  "language": "tr", "industry": "string", "tags": ["tr","lookalike", ...],
  "isBuiltIn": true, "isShared": false, "orgId": null, "createdByUserId": null,
  "learningMoment": "string (TR) — the tell(s)"
}
```
