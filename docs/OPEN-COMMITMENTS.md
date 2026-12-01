# OPEN COMMITMENTS — PhishSim AI

**Why this file exists.** Things agreed in a working session and deferred to "next time" were
getting lost, and resurfacing weeks later as "why was this never done?". Chat history is not a
tracking system: it scrolls, it compacts, and the next session starts from a summary. Anything
deferred goes HERE, in the repo, with a date and an owner — or it does not count as agreed.

**Rules.**
- Add the item the moment it is deferred, not later. If it is worth saying "we'll do it next
  session", it is worth one line here.
- Every item names WHO it is waiting on: `founder` (needs Kaan's decision) or `operator`
  (engineering work, no decision needed).
- Remove an item only when it is DONE and verified, or explicitly killed — and say which.
- Age is the point. An item sitting here for weeks is either not real or is being avoided; both
  are useful signals.

Last reviewed: 2026-11-30

---

## Waiting on the founder (decisions, not work)

| Since | Item | Note |
|---|---|---|
| 2026-08-14 | **Escalation #40** — Aria's replacement email variants | Recommendation: REJECT. Live copy already leads with price, 10-min setup, set-and-forget, and its prices are Stripe-verified |
| 2026-08-24 | **Posture fairness rule** — should a day spoiled by an OPERATOR action count against the product's clean-day streak? | The 2026-08-19 breakers came from an operator test task targeting a protected path. Needs a decision before it is coded |
| 2026-08-24 | **Raise RAMP_MAX 50 → 100/day?** | `PS-RAMP-HOLD-01` requires evidence that enrichment keeps pace for ~3 consecutive days. Not measured yet |
| 2026-09-08 | **`server/outreach/*` is a second, fully-built lead-gen/outreach stack (Apollo discovery + LinkedIn-via-Telegram queue) that has never run** — wire it up or delete it | None of its three routes is in any `vercel.json` cron; its table (`outreach_leads`, created via MySQL-syntax DDL) is a different, unverifiable table from the sanctioned `ps_outreach_leads`. See `docs/ALTERNATIVE_CHANNELS_INVESTIGATION.md` Finding 1. Do **not** cron it on without a founder decision. |
| 2026-11-30 | **PS-PRICE-RETAIL-SYNC — sync Stripe to the new retail prices and wire live checkout** | PS-PRICE-RETAIL put competitor-aligned retail prices live on both sites ($99 / $179 / $399 / 250+ contact, `client/src/content/retailPricing.ts`) as **display-only**: Stripe still holds the OLD prices ($149/$299/$749/$1499) and every retail CTA routes to the 30-day free trial or contact, so no customer is charged the old amount at the new number. Once pricing is firmed up: update Stripe to the retail numbers — **both the monthly ($99/$179/$399) AND the annual (monthly × 10 = $990/$1,790/$3,990; PS-PRICE-RETAIL-ANNUAL, 2026-12-01) prices** — wire live checkout for both billing intervals, and point Finn's Stripe-match at the retail numbers. The annual figures are derived in code (`RETAIL_ANNUAL_MONTHS = 10` in `retailPricing.ts`), so syncing monthly keeps annual consistent. Until then the Monthly/Annual toggle is display-only and every CTA stays trial/contact (guarded by `server/os/agents/retailDisplayPricing.test.ts`). |

## Operator work (no decision needed — just not done yet)

| Since | Item | Note |
|---|---|---|
| 2026-12-01 | **PS-MIA-TR — optional Turkish-native voice for Mia** | Mia is now fully Turkish for `locale=tr`: widget text (catalog `mia.*`), replies (persona prompt branches to Turkish), and voice (ElevenLabs speak route uses `eleven_multilingual_v2` + STT `tr-TR` for tr). The multilingual model pronounces Turkish correctly, but on the default English-origin voice (`cgSgspJ2msm6clMCkdW9`) it has a non-native accent. For a Turkish-native-sounding voice (Kaan's stated preference), provision/choose a Turkish ElevenLabs voice and set its id in env **`ELEVENLABS_VOICE_ID_TR`** (the speak route already reads it and falls back to the default when unset — no code change needed). **Update 2026-12-01 (PS-MIA-VOICE-OUT):** `ELEVENLABS_VOICE_ID_TR` is now set in prod, so Turkish Mia speaks in the Turkish voice via the multilingual model; and the widget now actually PLAYS her replies (autoplay-unlock on gesture, persisted mute toggle `mia_voice`, per-message replay/stop, silent fallback to text). Voice id still comes from env (never hardcoded). EN voice (`eleven_turbo_v2_5`, default voice) unchanged. This item remains only as the config reference for the Turkish voice id. |
| 2026-08-24 | **Follow-up ladder has no touch 2 in the generic loop** | Correct today: touch 2 has its own batch path (`runTouch2Batch`). Post-cutoff T1 ≥5d now get approved T3 copy on that same path (O.32.11). Do not fold T2-price copy into the generic loop. |
| 2026-11-30 | **PS-I18N-APP — Turkish localization of the authed app (pages DONE; 2 items blocked/flagged)** | PS-I18N-01 shipped the foundation + funnel/nav/Dashboard. Earlier PS-I18N-APP passes added Gamification, Analytics, Targets, Training, CampaignDetail, Campaigns + the EN `/trial` price fix. **This pass COMPLETED the remaining pages (full pages, EN verbatim, catalog+useT): OrgSettings (`oset.*`, Stripe plan IDs/prices untouched), Templates (`tpl.*`), MspPortal (`msp.*`), ComplianceCenter (`cc.*`) INCLUDING the printable compliance certificate and the audit-report HTML export** (`<html lang>` + tr-TR date formatting follow locale; fixed labels/disclaimers via `t()`). Guarded by `server/os/i18nCatalog.test.ts` (EN/TR key parity, non-empty, placeholder parity — auto-covers all new keys) and `server/os/i18nAppPages.test.ts` (per-namespace TR assertions + page source scan). **REMAINING — (1) BLOCKED on prod DB:** `users.locale` persistence migration (`docs/migrations/PS-I18N-LOCALE.sql`) still not applied — `phishsim-prod`/`ep-spring-leaf` not reachable from the agent's Neon connection (only ScrollFuel `ugc-agency`/ep-purple-surf and VellaChat visible). A human with phishsim-prod access must apply + verify via information_schema, then wire `users.locale` into Drizzle + a tRPC setter (localStorage persistence works meanwhile). Training MODULE content is translated and ready at **`server/seed_modules_tr.json`** (20 modules, `language:"tr"`) — seed it into phishsim-prod alongside the EN rows when the DB is reachable (same blocker; do NOT seed against the wrong DB). **(2) Server-rendered recipient pages:** the teachable-moment landing/report pages (`server/email/tracker.ts`) and transactional emails are rendered server-side keyed by tracking token with **no locale source** (no DB locale column yet — same blocker), so they stay EN until the locale column exists and is threaded from the campaign's org. **RESOLVED (PS-I18N-COMPLIANCE-TR, 2026-12-01):** the earlier "ComplianceCenter per-framework legal body-text left in English / needs legal translation" hold is CLOSED. The TR side is now locale-aware — it no longer translates US statute; instead it presents **authored Turkish frameworks** (`FRAMEWORKS_TR` + `CERT_REGULATORY_LANGUAGE_TR`): KVKK (6698, awareness as an idari tedbir under the Kurum's Kişisel Veri Güvenliği Rehberi; legal basis framed as meşru menfaat + aydınlatma + ölçülülük, not açık rıza), ISO/IEC 27001:2022 Annex A 6.3, and BİGR (public sector / critical infrastructure). The certificate/report are reframed as a "Güvenlik Farkındalığı Programı — Uyum Kanıt Paketi" with a "Bu belge hukuki danışmanlık değildir." line. Strict non-overclaim (never "sertifikalı"; only "destekler / kanıt üretir"), no fabricated article numbers. **EN/US side is byte-for-byte unchanged** (keeps `FRAMEWORKS` + `CERT_REGULATORY_LANGUAGE`). Guarded by the TR-compliance tests in `server/os/i18nAppPages.test.ts`. |
| 2026-11-30 | **Scrub MSSP seat prices from the SEO cluster copy** | PS-RETAIL-01 removed all MSSP pricing from the landing and its meta (home/`/tr`/`/pricing`/`/trial`/`/knowbe4-alternative`). The SEO cluster body copy in `client/src/content/seoLandings.ts` (knowbe4-vs/-pricing/-for-msps, phishing-simulation-software, etc.) still contains "60¢/user, $299/500 seats" style MSSP numbers. Rework that copy to retail USD framing, checking `claims:check` (`scripts/generatePriceClaims.ts`) doesn't trip. Not done yet (kept the retail-pricing surface stable while Kaan restructures pricing). |

## Closed this review (2026-11-30)

| Since | Item | Closed how |
|---|---|---|
| 2026-11-30 | **Concept A — migrate the app/dashboard pages** | DONE (PS-RETAIL-02) — shadcn design tokens retargeted to Concept A in `client/src/index.css` (reskins every token-driven page: dashboard, auth/signup, settings, SEO, blog), plus a hardcoded-class sweep (violet/purple→glow, indigo/cyan/blue→sky, slate/zinc/gray→reef/trench/kelp/foam, bg-black→abyss) across all `.tsx`. Audit: zero numbered old-theme classes remain. Exceptions (intentional, not app chrome): `Templates.tsx` per-brand swatch hexes; the generated printable compliance certificate CSS in `ComplianceCenter.tsx`. |
| 2026-11-30 | **Turkish template library — grow to 100+** | DONE (PS-RETAIL-02) — `server/trLookalikeTemplates.json` now holds 102 unique current-2026 Turkish lookalike templates (invented brands, our own CSS graphics, `{{TRACKING_LINK}}`, `learningMoment`); wired into the built-in set + seed. Generator already steered to the same lookalike rule. |
| 2026-11-30 | **TR site audit (PS-TR-AUDIT): English on TR surface, Turkish chars, full theme coverage** | DONE — (1) removed English from the /tr visitor surface: "white-label"→"markanıza özel", FAQ "BT generalistleri"→"BT ve İK ekipleri" (kept exceptions: PhishSim AI, MSP/MSSP, ConnectWise Manage/Halo, API/QR/SSO/CSV/SPF-DKIM-DMARC/USD, and the deliberate "sign-up & panel are currently English" line). No Turkish SEO/blog pages or cookie banner exist. (2) Fixed de-accented Turkish tag slugs in all 102 templates (ödeme/eğitim/gümrük/doğrulama/şifre/maaş/çekiliş/erişim/mülakat/paylaşım/sipariş/toplantı/yazıcı/askıya-alma/iş/antivirüs/e-ticaret); template names/subjects/learningMoments were already correctly accented; no mojibake. (3) Theme: remapped the internal HQ OS components (`components/os/*`, `MiaWidget`) + `MspPortal` default brand colour to Concept A; every page cls=0 old-theme. Intentional exceptions (not app chrome): `Templates.tsx` per-brand swatch hexes; the two generated print documents (compliance certificate + audit report) in `ComplianceCenter.tsx`. |

## Closed this review (2026-09-14)

| Since | Item | Closed how |
|---|---|---|
| 2026-08-24 | Merge PR #272 — hourly drip, separate follow-up budget, touches 3+4 live | DONE — merged. Ledger was stale. |
| 2026-09-03 | Subject-line bandit on opens that can never fire | DONE — PR #311 switches the bandit to `outcomeEvent:'replied'` (plain-text doctrine; open pixel never applied). |
| 2026-08-14 | Marcus remote `/architect/code` 401 every run | DONE — PhishSim `/code` now accepts the Mac watcher's HQ `x-os-secret` (7.10 §0 / O.20). Canonical daemon remains `/Users/kaan/HQ/marcus_watcher.py`; this repo cannot restart launchd. |
| 2026-08-19 | Daily Marcus health false alarm (stale ~4h overnight) | DONE — 7.10-aligned: GitHub Actions `marcus.yml` overnight skip is NOT Mac Marcus down. Heartbeat no longer pokes a cloud duplicate and no longer pages on stale. Pages only if 4/5 Actions runs failed (jam). Founder brief renders `watcher_heartbeat` age (O.3, 30m). |
| 2026-08-24 | Signup canary never `{ok:true}`; org/trial missing from register JSON | DONE — register returns `{ ok:true, success:true, user, trial }`. QA smoke POSTs `/api/auth/register` `{}` and expects 400 (route live). |
| 2026-08-19 | Signup/login DB outage returns generic 500 | DONE — `isDatabaseUnavailable` → HTTP 503. `oauth.ts` is Marcus-protected; delivered by this operator pass. |
| 2026-08-14 | `mobileOptimizedTemplates.ts` — 439 lines, zero callers | DONE — wired: Janet D0 welcome uses `trialStartedEmail`. Cold outreach stays plaintext. |
| 2026-08-19 | Escalation auto-resolve never visible (`cronFounderBrief` swallowed triage) | DONE — triage result or error is included in the founder-brief JSON. Failures are no longer silent. |

---

*Sister file: `docs/OPEN-COMMITMENTS.md` in dreamturkiye/ugc-agency for ScrollFuel and the
Defne/fanagent work.*

- [2026-12-01] PS-MIA-TR-VOICE — native Turkish voice provisioning (owner: Kaan).
  `ELEVENLABS_VOICE_ID_TR` is set to `4XsbOSxQHw4NUVaEeo2o`, but that voice is not in PhishSim's
  own ElevenLabs account, so ElevenLabs rejects it and `/api/mia/speak` now falls back to the
  premade multilingual voice (PS-MIA-TR-VOICE-02 — correct Turkish, non-native accent). To use the
  chosen native voice: add/share that voice into PhishSim's ElevenLabs account (or point
  `ELEVENLABS_API_KEY` at the account that owns it), then confirm `ELEVENLABS_VOICE_ID_TR`.
