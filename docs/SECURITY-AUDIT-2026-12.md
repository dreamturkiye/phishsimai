# PhishSim AI — Security Audit (PS-SEC-AUDIT-2026-12)

**Date:** 2026-12-02
**Scope:** Full security audit of the multi-tenant SaaS (employee PII). Tenant isolation and
auth were the top priority. Audited against the prior audit (`PHISHSIM_AUDIT.md` / PS-AUDIT-01,
which was architectural "failure-shapes", not a dedicated security pass — see Prior-audit delta)
and covered the new surfaces added since (PR #363 AI-core, #374 Google dir-sync, #375–#378
Tier-2/Tier-3, #379/#381 SMS, #383 Dark Web).
**Method:** read-only review of `server/`, `api/`, `client/`, `vercel.json`, the drizzle schema,
plus a static scope-scan of every tRPC procedure and `pnpm audit --prod`. Claims cite `file:line`.
Live prod DB/Vercel state was not mutated.

**Baseline after this audit's safe fixes:** `tsc` 0 · `ci:detectors` clean · `claims:check` fresh
· full `build` 0 · `vitest` 2350 passed / 4 failed (the 4 pre-existing live-DNS tests only:
`step0Proof.test.ts` + 3 in `server/os/agents/dex.test.ts`).

---

## Prior-audit delta

PS-AUDIT-01 (`PHISHSIM_AUDIT.md`) documented four **failure shapes** (shared singletons across
products, wrong-DB work, spec drift, infra-not-in-spec) — not classic appsec. Nothing it fixed
has regressed: the `SECURITY:`-commented controls in `server/_core/index.ts` (CORS allowlist,
JWT_SECRET enforcement, helmet, rate-limiters) are all still present.

**But the single most important finding of this audit IS one of PS-AUDIT-01's documented shapes.**
PS-AUDIT-01 warned (verbatim, in `api/handler.ts:~200`): *"a route mounted in `_core` is a route
that 404s in prod … code that exists, looks wired, and is unreachable."* The entire security
middleware stack (helmet, CORS, rate-limiting, 1mb body cap) lives **only** in
`server/_core/index.ts` — the local **dev** server — and was never carried into the Vercel
serverless path (`api/handler.ts` → `server/productApiMount.ts`), which is what actually runs in
production. The controls look wired; in prod they are unreachable. See HIGH-1.

---

## Counts by severity

| Severity | Count | Auto-fixed (this PR) | Needs founder/eng review |
|---|---|---|---|
| Critical | 0 (app) + 2 (deps) | 2 dep CRITICALs resolved | 0 |
| High | 1 | 1 (prod headers) | dependency HIGHs (see Low/Deps) |
| Medium | 3 | 1 (unauth DDL endpoint gated) | 2 (prod rate-limit, prod body-limit) |
| Low | 5 | safe dep bumps | CSP, blog HTML sanitize, others |

No cross-tenant data-leak (the #1 risk) was found. Tenant isolation is sound end-to-end.

---

## What was verified SOUND (no action needed)

- **Tenant isolation (tRPC):** `protectedProcedure`/`adminProcedure` gate correctly
  (`server/_core/trpc.ts:13-45`). A static scan of all 144 procedures found **every** procedure
  that accepts `input.orgId` calls `requireOrgMember(input.orgId, ctx.user.id[, admin])`
  (`server/routers.ts:109-114`) **before** any data access, so a user cannot pass another org's
  id (no IDOR). No `publicProcedure` touches the DB. The one scan outlier, `psa.upsertMapping`
  (`server/routers.ts:2053`), is MSP-tenant-scoped via `requireMspTenant(ctx.user.id)` — benign.
- **DB helpers all org-scoped:** `getCampaigns`, `getCampaignResults`, `getTargets`,
  `getGamificationScores`, `getOrgMember`, `getVerifiedDomains` all filter by `orgId`
  (`server/db.ts`). `getCampaignResults(campaignId, orgId?)` has an optional orgId, but **every**
  caller passes it (`server/routers.ts:885,1294,1320,1376`, `server/api/productApiV1.ts:68,96`,
  `server/reports/exportRoutes.ts:60,90`).
- **Customer read-API (`/api/v1/*`):** bearer token **hashed at rest** (`resolveApiToken` →
  `hashOpaqueToken`, `server/auth/securityDb.ts:179-192`), scope-checked, per-token rate-limited,
  every query org-scoped by `token.orgId` (`server/api/productApiV1.ts`). Read-only; a leaked
  token cannot write or cross orgs.
- **2FA / API tokens / password policy:** TOTP secret stored **encrypted** (`secretEnc`), recovery
  codes **hashed**, API tokens returned without the hash (`server/auth/securityDb.ts:98-168`).
  Password policy resolved from `org_security_settings` with safe defaults.
- **Dark Web module (`server/darkweb/`):** org-member-gated (`requireOrg` →
  `getOrgMember`, `http.ts:26-34`); **consent-limited** to the org's OWN enrolled targets /
  verified domains (`service.ts`); **no SSRF** — fixed provider hosts (`xposedornot.ts:24`,
  `hibp.ts:27`, `pwnedPasswords.ts:26`), inputs `encodeURIComponent`-escaped, 8–12s timeouts; the
  API key is only ever sent in a request header, never logged or returned; passwords checked by
  **k-anonymity** (first 5 SHA-1 chars only). Stores counts/metadata, never a credential value.
- **SMS module (`server/sms/`):** per-org gateway credentials **AES-256-GCM** encrypted with no
  plaintext fallback (`crypto.ts`); send-boundary guard (`smsGuard.ts`) enforces enrolment +
  per-org suppression (`org_do_not_sms`) + Turkish İYS commercial-consent, **fails closed**;
  fixed vendor hosts (`netgsm.ts:18-19`, `iletimerkezi.ts`), 20s timeout, creds never logged and
  stripped from any returned `raw`; phone normalised/validated (`phone.ts`). Inbound opt-out
  webhook only **adds** to the suppression list (fail-safe) and validates the number.
- **Consent / suppression gates:** domain-enrollment (`org_verified_domains`), `org_do_not_email`,
  `org_do_not_sms`, and the compliance trigger `trg_assert_target_domain_enrolled` form a shared
  floor every send path shares (`server/lib/complianceGuard.ts`, `server/sms/smsGuard.ts`).
- **SQL injection:** drizzle is parameterised throughout. The only `sql.raw`/`sql.query` identifier
  interpolations use **hardcoded constant** table/column names (documented at
  `server/os/truthReport.ts:76-79`; `server/outreach/outreachSequence.ts:129` builds
  `touch${n}_sent_at` from a number; the `ensure*.ts` files run literal DDL). Record ids are
  always parameterised. No user-controlled SQL.
- **Cron endpoints:** guarded by `okCronOrHq` (CRON_SECRET or HQ_SECRET,
  `server/os/routes.ts:71-74`), applied on every cron handler; `/api/os/diag` (secret inventory)
  is behind the same guard (`api/handler.ts`). Resend webhook verifies `?secret=` against
  CRON_SECRET; Stripe/Resend delivery webhooks verify signatures over the raw body.
- **Secrets:** `.env`/`.env*` gitignored (`.gitignore:11-15,118`); no hardcoded secrets found in
  `server/`; `JWT_SECRET` enforced `>=32` chars at startup (`server/_core/index.ts:47-51`).
- **CORS (prod):** the authenticated API sends **no** `Access-Control-Allow-Origin` in prod
  (the `cors` middleware is dev-only), i.e. the browser same-origin default — there is **no**
  broad `*`-with-credentials. (The dev server uses an explicit allowlist,
  `server/_core/index.ts:85-99`.)

---

## HIGH

### HIGH-1 — Production responses carry no security headers  ✅ FIXED (safe, this PR)
- **Where:** helmet is applied only in `server/_core/index.ts:65-83` (the **dev** Express server).
  The prod serverless path `api/handler.ts` → `server/productApiMount.ts` registers no helmet, and
  `vercel.json` had no `headers` block.
- **Impact:** production (`phishsimai.com`) served responses with no HSTS, `X-Content-Type-Options`,
  `X-Frame-Options`/frame protection, or `Referrer-Policy` — exposure to clickjacking, MIME
  sniffing, and protocol-downgrade.
- **Fix applied:** added a `headers` block to `vercel.json` applying to all routes:
  `Strict-Transport-Security` (2y, includeSubDomains, preload), `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `X-DNS-Prefetch-Control: off`, `Permissions-Policy: browsing-topics=()`. Purely additive response
  headers — no routing/behaviour change. **CSP was intentionally left out** (see LOW-1 — it can
  break Stripe.js; founder decision).

---

## MEDIUM

### MED-1 — Unauthenticated DDL endpoint `/api/admin/migrate-outreach`  ✅ FIXED (safe, this PR)
- **Where:** `server/_core/index.ts:127` — executed `CREATE TABLE …` with no auth. (Dev-server
  only; it is NOT mounted in the prod `mountProductApi` path, and its DDL is MySQL syntax against a
  Postgres DB so it would error — real-world exposure was low.)
- **Fix applied:** gated behind `ADMIN_SEED_SECRET` + prod-disable, exactly like the adjacent
  `/api/admin/seed`. Adds auth; weakens nothing.

### MED-2 — No app-level rate-limiting in production  ⚠️ NEEDS REVIEW
- **Where:** `express-rate-limit` (global 200/15m + strict 20/15m on `/api/trpc/auth` and
  `templates.generate`) exists only in `server/_core/index.ts:102-106` (dev). The prod path has
  none. (`/api/v1/*` has its own per-token limiter; cron routes are secret-gated.)
- **Impact:** `/api/trpc/auth` (login) and public endpoints have no brute-force / enumeration /
  DoS throttle in prod.
- **Recommendation (not auto-applied — behaviour/infra risk):** in-memory limiting is ineffective
  across Vercel lambdas; use **Vercel Firewall** rate rules or an Upstash/Redis-backed limiter,
  prioritising `/api/trpc/auth`. Logged as a founder decision in OPEN-COMMITMENTS.

### MED-3 — Production JSON body limit is 50mb  ⚠️ NEEDS REVIEW
- **Where:** `api/handler.ts:~46` `express.json({ limit: "50mb" })` vs `1mb` in dev
  (`server/_core/index.ts:115`).
- **Impact:** a single 50mb JSON body can exhaust a lambda's memory (DoS of a shared process).
- **Recommendation (not auto-applied):** reduce to ~10mb (or per-route limits) **after** confirming
  no bulk CSV import / directory-sync payload legitimately exceeds it. Logged in OPEN-COMMITMENTS.

---

## LOW

- **LOW-1 — No Content-Security-Policy in prod.** ⚠️ NEEDS REVIEW. The dev helmet CSP
  (`server/_core/index.ts:66-80`) uses `script-src 'self'`. Applying that verbatim at the edge
  could break **Stripe.js / checkout** and any third-party script. Decide the policy (allow
  `js.stripe.com`, a Stripe `frame-src`) then add to the `vercel.json` headers. Logged in
  OPEN-COMMITMENTS.
- **LOW-2 — Blog renders stored HTML with `dangerouslySetInnerHTML`** (`client/src/pages/BlogPost.tsx:34`,
  `post.bodyHtml`). Content is admin-authored, but recommend sanitising (DOMPurify is already a
  dep) to harden against a compromised author path. (The shadcn `chart.tsx:81` injection is
  config-generated CSS — safe.)
- **LOW-3 — `/api/sms/inbound` is unauthenticated** (`server/_core/index.ts:205`) — by design
  (vendor webhook). It only adds opt-outs (fail-safe) and validates org+number; an attacker knowing
  an `orgId` could add noise opt-outs (suppresses sending — safe direction). Recommend a
  per-org/IP rate-limit when the prod limiter (MED-2) lands.
- **LOW-4 — Public OS beacons/webhooks** (`/api/os/bug-report`, `/api/os/analytics/collect`,
  `/api/os/open`) are unauthenticated by design. `bug-report`/`analytics/collect` could be
  spammed/poisoned. Low impact (internal OS telemetry, not customer data); fold into MED-2's
  limiter.
- **LOW-5 — `/api/v1/*` per-token rate limiter is in-memory** (`server/api/productApiV1.ts:22-33`):
  per-lambda, so the effective limit is looser than configured under concurrency. Same shared-store
  fix as MED-2.

---

## Dependencies (`pnpm audit --prod`)

Baseline: **2 critical, 41 high** (+ 76 moderate / 18 low), mostly transitive.

**Resolved in this PR (safe):**
- **Both CRITICALs:** `fast-xml-parser` 5.2.5 → 5.12.1 (entity-encoding bypass) and `proxy-addr`
  2.0.7 → 2.0.8 (IPv4-mapped IPv6 spoofing) — via within-major `pnpm.overrides`.
- **Direct within-caret patch bumps:** `axios` → 1.22.0 (prototype-pollution / proxy-leak /
  ReDoS set), `@trpc/server`+`@trpc/client`+`@trpc/react-query` → 11.36.0 (aligned; prototype
  pollution — the affected `experimental_nextAppDirCaller` is not used), `ws` → 8.23.1, `nanoid`
  → 5.1.16, `zod` → 4.6.7, `sharp` → 0.35.6, `mysql2` → 3.26.0, `postcss` → 8.5.34.
- **Transitive HIGH overrides (within-major patch):** `body-parser` → 1.20.9, `path-to-regexp`
  → 0.1.13, `form-data` → 4.0.6.
- Full build + `tsc` + the 2350-test suite stay green after all bumps.

**Left for the operator (NOT auto-applied — major bump or no fix):**
- **`undici`** — transitive 5.29.0 (`<6.29.1`) via an older consumer; fixing needs a major bump —
  verify the consumer tolerates undici 6/7 first.
  - **RESOLVED 2026-12-02 (PS-SEC-HARDEN-02):** the consumer was `@vercel/blob@0.27.3`. Bumped
    `@vercel/blob` → 2.9.0 (first line on undici ^6), which resolves undici to **6.29.1** and drops
    5.29.0 from the tree. `storage.ts` uses only `put`/`del` with stable options — green through tsc,
    full build, and the suite.
- **`drizzle-orm` 0.44.x → 0.45.2** (SQL-identifier escaping) — a minor ORM bump; apply and run the
  full suite. Live exploitability is low here (all `sql.raw` identifiers are hardcoded).
  - **RESOLVED 2026-12-02 (PS-SEC-HARDEN-02):** bumped to **0.45.4** (drizzle-kit 0.31.4 → 0.31.5);
    no query-API breakage — tsc + full build + the 2350-test suite stay green.
- **`lodash` / `lodash-es`** `_.template` code-injection — no patched 4.x release exists yet
  (advisory lists `>=4.18.0`); track upstream.
  - **ASSESSED 2026-12-02 (PS-SEC-HARDEN-02):** NOT exploitable — lodash 4.17.21 is transitive via
    `recharts` only; the app imports no lodash and never calls `_.template` (grep clean across
    `client/`/`server/`/`api/`). No patched 4.x exists and an override cannot help; left pinned and
    tracked.

**Also added in PS-SEC-HARDEN-02 (the two behaviour-changing founder decisions this audit deferred):**
- **CSP** — a strict, Stripe-safe `Content-Security-Policy` added to `vercel.json` (see
  `docs/OPEN-COMMITMENTS.md`), with mutually-exclusive sources so the inline-script utility pages
  (`hq.html`, `outlook-addin`) are not broken.
- **Prod JSON body limit** — reduced 50mb → 10mb in `api/handler.ts` (covers the CSV target import
  with wide margin; no base64 upload path exceeds it). Prod app-level rate-limiting (the third
  deferred item) remains a founder decision.

---

## Files changed in the safe-hardening PR
- `vercel.json` — add production security `headers` block (HIGH-1).
- `server/_core/index.ts` — gate `/api/admin/migrate-outreach` behind `ADMIN_SEED_SECRET` (MED-1).
- `package.json` — `pnpm.overrides` for the 2 CRITICALs + 3 transitive HIGHs; lockfile bumps for
  the direct within-caret patches.
- `pnpm-lock.yaml` — resolved versions.
- `docs/OPEN-COMMITMENTS.md` — one founder row (hardening decisions) + one operator row (remaining
  dep HIGHs).
- `server/os/briefingFixes.test.ts` — ledger owner counts 9→10 / 21→22 (convention).
