# PhishSim AI — Tier-3 tender gap scorecard (şartname closeout)

**What this is.** The Turkish-government phishing-simulation tender (şartname) listed capability
requirements. Tier-1 and Tier-2 closed earlier (#371–#376: directory sync, USB-drop, surveys,
policy sign-off, content). This file tracks the **Tier-3, cloud-side, closeable** gaps and maps each
to the şartname item it satisfies, with where it lives in the code. It is a living scorecard — a row
moves to ✅ only when the feature is on `main` and (for DB-backed ones) its migration is recorded.

Legend: ✅ shipped · 🟡 in progress · ⚪ not started.

| # | Şartname requirement (gap) | Status | PR | Where it lives |
|---|---|---|---|---|
| 1 | **İki adımlı doğrulama (2FA/TOTP)** for admin login — optional per org, authenticator-app enrolment, recovery codes, no plaintext secrets | ✅ | A | `server/auth/totp.ts`, `secretBox.ts`, `securityDb.ts`; login in `server/_core/oauth.ts` (+`sdk.ts`); UI `client/src/components/SecurityTab.tsx`, `pages/Login.tsx`; tables `user_twofa`, `org_security_settings` (0047/0049) |
| 2 | **Müşteri API jetonu** — per-org tokens (create/revoke, shown once, hashed) + documented read API, rate-limited, org-scoped | ✅ | A | `server/api/productApiV1.ts`, `auth/securityDb.ts` (`api_tokens`, 0048); router `security`/`apiTokens` in `routers.ts`; docs `docs/PHISHSIM-API-TR.md` |
| 3 | **Parola politikası** — configurable per org (min length, complexity, optional expiry), enforced on set/reset | ✅ | A | `server/auth/passwordPolicy.ts`; enforced in `oauth.ts` register + `/api/auth/password`; policy in `org_security_settings` (0049); UI Security tab |
| 4 | **Geri dönüşüm kutusu (Çöp Kutusu)** — soft-delete + restore for campaigns/targets/templates, hard-delete gated | 🟡 | B | (PR B) |
| 5 | **Eğitim/sınav sertifikası (PDF)** — per-user completion certificate by score via Turkish-safe HTML print-to-PDF | 🟡 | B | (PR B) |
| 6 | **A–F notlandırma** — map scores to A/B/C/D/F across analytics, reports, certificates | 🟡 | B | (PR B — note: the read API already returns the A–F grade via `riskGrade`) |
| 7 | **Rapor dışa aktarma — XLSX / PDF / CSV** on customer reports (campaign + analytics) | 🟡 | B | (PR B) |
| 8 | **Gönderilmeyecekler listesi (Do-not-email)** — explicit per-org exclusion honored on EVERY send (phishing, survey, policy, USB) | 🟡 | B | (PR B — wires into the shared `checkSendAllowed` compliance floor) |
| 9 | **SIEM olay dışa aktarma** — security/campaign events to a configurable webhook in CEF or JSON, per org | 🟡 | B | (PR B) |

## Guardrails held across all Tier-3 work
- Lookalike/invented brands only; consent + verified-domain gates intact (the do-not-email list in
  #8 only *strengthens* the floor — it can block, never widen, who may be mailed).
- Credential values are never stored; 2FA secrets are AES-256-GCM encrypted; API tokens and
  recovery codes are SHA-256 hashed (shown once). No secret is printed or hardcoded.
- Stripe untouched. Concept A. EN/TR catalog parity for every new string. `claims:check` green.
- Every DB change is additive + idempotent, self-healed at runtime, and recorded as an
  `OPEN-COMMITMENTS.md` operator row with verify queries (prod never breaks pre-apply).
