import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { readOpenCommitments } from './founderBrief'

describe('Marcus overnight false-alarm (issue #312) — 7.10 Mac daemon', () => {
  it('does not poke a cloud-Marcus duplicate and does not page on Actions stale', () => {
    const src = readFileSync('scripts/marcus-heartbeat.mjs', 'utf8')
    expect(src).toContain('com.kaanos.architect')
    expect(src).toContain('watcher_heartbeat')
    expect(src).not.toContain('actions/workflows/marcus.yml/dispatches')
    expect(src).not.toContain('ALERT_STALE_HOURS')
    expect(src).toContain('failing')
    const hb = readFileSync('.github/workflows/marcus-heartbeat.yml', 'utf8')
    expect(hb).toContain('actions: read')
    expect(hb).not.toMatch(/actions:\s*write/)
  })

  it('empty workflow_dispatch still falls through to the scheduled picker', () => {
    const resolve = readFileSync('scripts/marcus-resolve-task.mjs', 'utf8')
    expect(resolve).toContain('Empty dispatch')
    expect(resolve).toContain('scheduled picker')
    const workflow = readFileSync('.github/workflows/marcus.yml', 'utf8')
    expect(workflow).toMatch(/task:[\s\S]*required: false/)
  })
})

describe('escalation triage is visible on the founder-brief cron', () => {
  it('cronFounderBrief includes triage result or error in JSON (no swallowed catch)', () => {
    const routes = readFileSync('server/os/routes.ts', 'utf8')
    expect(routes).toContain('cronFounderBrief')
    expect(routes).toContain('triageEscalations')
    expect(routes).toMatch(/res\.json\(\{ ok: true, triage, \.\.\.result \}\)/)
    expect(routes).not.toMatch(/await triageEscalations\(COMPANY\)\.catch\(/)
  })
})

describe('OPEN-COMMITMENTS ledger — 2026-09-14 review', () => {
  it('does not ingest the Closed section as still-open operator work', () => {
    const items = readOpenCommitments()
    expect(items.some((c) => /Merge PR #272/i.test(c.item))).toBe(false)
    expect(items.some((c) => /401 every run/i.test(c.item))).toBe(false)
    expect(items.some((c) => /mobileOptimizedTemplates/i.test(c.item))).toBe(false)
    // PS-PRICE-RETAIL (2026-11-30): +1 founder item (PS-PRICE-RETAIL-SYNC — sync Stripe to the new
    // retail prices + wire live checkout). Was 4.
    // PS-ENTRA-DIRSYNC-01 (2026-12-01): +1 founder item (register the Microsoft 365 / Entra ID app
    // + set env — only Kaan can do the Azure registration/consent). Was 5.
    // PS-GOOGLE-DIRSYNC-01 (2026-12-01): +1 founder item (create the Google Cloud OAuth app + set env
    // — only Kaan can do the Google Cloud project/consent-screen setup). Was 6.
    // PS-SEC-AUDIT-2026-12 (2026-12-02): +1 founder item (security hardening decisions — CSP,
    // prod rate-limiting, body-limit reduction left for founder/eng). Was 9.
    // PS-TIER2 PR-2 (2026-12-02): +2 founder items (awareness video production; remaining posters
    // need design). Was 7.
    expect(items.filter((c) => c.owner === 'founder').length).toBe(10)
    // PS-RETAIL-02 (2026-11-30): two of the three PS-RETAIL-01 operator items are now DONE and moved
    // to the Closed section (Concept A app-page migration; TR templates to 100+). Open operator items
    // remaining: the follow-up-ladder note + the SEO-cluster MSSP-price scrub = 2.
    // PS-I18N-01 (2026-11-30): +1 operator item (PS-I18N-APP — remaining authed-page translation). Was 2.
    // PS-MIA-TR (2026-12-01): +1 operator item (optional Turkish-native voice id for Mia). Was 3.
    // PS-AI-CORE (2026-12-01): +4 operator items (AI-core migrations pending prod apply; in-app admin
    // UI screens; evidence export print-to-PDF vs native binary PDF; vishing video skipped). Was 4.
    // PS-AI-UI / PS-AI-AUTOPILOT (2026-12-01): −1 (in-app admin UI screens DONE → Closed) and +4
    // (migration 0041 pending prod apply; SMS delivery rail; vishing telephony; backend-audit
    // non-blocking findings). Was 8.
    // PS-MIA-KB (2026-12-01): +1 operator item (product gaps Mia now states honestly: CSV import UI,
    // MSP provision access path, consolidated MSP report, Google Workspace allowlist, tenant staff
    // audience). Was 11.
    // PS-ENTRA-DIRSYNC-01 (2026-12-01): +1 operator item (apply migration 0042 to prod — entra
    // connection/sync tables + targets.source/externalId). Was 12.
    // PS-GOOGLE-DIRSYNC-01 (2026-12-01): +1 operator item (apply migration 0043 to prod — google
    // connection/sync tables). Was 13.
    // PS-TIER2 (2026-12-02): +3 operator items (apply migrations 0044–0046 to prod — USB-drop /
    // surveys / policy-ack tables; SMS delivery for surveys; Zimbra report zimlet). Was 14.
    // PS-TIER2 PR-2 (2026-12-02): +1 operator item (seed the expanded Turkish content into prod). Was 17.
    // PS-TIER3 PR-A (2026-12-02): +1 operator item (apply migrations 0047–0049 to prod — account
    // security tables + users.passwordChangedAt). Was 18.
    // PS-TIER3 PR-B (2026-12-02): +1 operator item (apply migrations 0050–0053 to prod — recycle-bin
    // soft-delete columns + do-not-email / SIEM / certificate tables). Was 19.
    // PS-DARKWEB-01 (2026-12-02): +1 operator item (apply migration 0055 to prod — darkweb_exposure_snapshots). Was 20.
    // PS-SEC-AUDIT-2026-12 (2026-12-02): +1 operator item (remaining dependency HIGHs — undici major bump,
    // drizzle-orm 0.45 minor, lodash no-fix-yet). Was 21.
    // PS-SIEM-PRESETS-01 (2026-12-02): +1 operator item (apply migration 0056 to prod — siem_configs.vendor
    // column for the named-vendor SIEM quick-connect presets). Was 22.
    expect(items.filter((c) => c.owner === 'operator').length).toBe(23)
  })

  it('signup canary pings the live register route without creating an account', () => {
    const smoke = readFileSync('server/os/architectAgent.ts', 'utf8')
    expect(smoke).toContain('/api/auth/register')
    expect(smoke).toContain('Expected 400 from register')
  })
})
