/**
 * PS-MIA-KB — "well-versed" is enforceable: every route, every nav label, every AI screen and every
 * capability section of docs/PHISHSIM-YETENEKLER-TR.md must be documented in Mia's knowledge base in
 * BOTH languages. A new feature without KB coverage fails the build here.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { EN, TR } from '../../../client/src/i18n/catalog'
import { SECTIONS } from './sections'
import { PLAYBOOKS } from './playbooks'
import { MSP_TABS, NAV, SETTINGS_TABS } from './nav'
import { foldTurkish } from './text'

const read = (p: string) => readFileSync(p, 'utf8')

/** Routes that are not customer-facing product surface (operator/internal) — exempt from coverage. */
const INTERNAL_ROUTES = new Set(['/hq', '/heal-test', '/404'])

const appRoutes = Array.from(read('client/src/App.tsx').matchAll(/<Route path="([^"]+)"/g)).map((m) => m[1])

describe('PS-MIA-KB coverage — every route in App.tsx is documented in both languages', () => {
  it('App.tsx exposes routes (sanity)', () => {
    expect(appRoutes.length).toBeGreaterThan(30)
  })
  for (const r of appRoutes) {
    if (INTERNAL_ROUTES.has(r)) continue
    it(`route ${r} has a KB section with EN + TR facts`, () => {
      const secs = SECTIONS.filter((s) => s.routes.includes(r))
      expect(secs.length, `no KB section documents ${r}`).toBeGreaterThan(0)
      for (const s of secs) {
        expect(s.facts.en.length).toBeGreaterThan(0)
        expect(s.facts.tr.length).toBeGreaterThan(0)
      }
    })
  }
  it('no KB section documents a route that does not exist', () => {
    const known = new Set(appRoutes)
    for (const s of SECTIONS) for (const r of s.routes) expect(known.has(r), `${s.id} documents unknown route ${r}`).toBe(true)
    for (const p of PLAYBOOKS) for (const r of p.routes) expect(known.has(r), `${p.id} references unknown route ${r}`).toBe(true)
  })
})

describe('PS-MIA-KB coverage — every sidebar label (catalog nav.*) is documented and the menu map mirrors the catalog', () => {
  const navKeys = Object.keys(EN).filter((k) => k.startsWith('nav.'))
  it('catalog has nav keys (sanity)', () => expect(navKeys.length).toBeGreaterThanOrEqual(19))
  for (const k of navKeys) {
    it(`${k} ("${TR[k]}") is covered by a KB section`, () => {
      expect(SECTIONS.some((s) => s.navKeys.includes(k)), `no KB section lists ${k}`).toBe(true)
    })
  }
  it('NAV table equals the catalog, EN and TR, and covers every nav key', () => {
    const tableKeys = new Set(NAV.map((n) => n.key))
    for (const k of navKeys) expect(tableKeys.has(k), `NAV missing ${k}`).toBe(true)
    for (const n of NAV) {
      expect(n.en, n.key).toBe(EN[n.key])
      expect(n.tr, n.key).toBe(TR[n.key])
    }
  })
  it('AppLayout nav hrefs match the NAV routes', () => {
    const layout = read('client/src/components/AppLayout.tsx')
    for (const n of NAV) expect(layout, n.key).toContain(`label: "${n.key}", href: "${n.route}"`)
  })
  it('Settings and MSP tab names mirror the catalog', () => {
    expect(SETTINGS_TABS.general.tr).toBe(TR['oset.tab.general'])
    expect(SETTINGS_TABS.members.tr).toBe(TR['oset.tab.members'])
    expect(SETTINGS_TABS.features.tr).toBe(TR['oset.tab.features'])
    expect(SETTINGS_TABS.domains.tr).toBe(TR['oset.tab.domains'])
    expect(SETTINGS_TABS.billing.tr).toBe(TR['oset.tab.billing'])
    expect(SETTINGS_TABS.general.en).toBe(EN['oset.tab.general'])
    expect(MSP_TABS.overview.tr).toBe(TR['msp.tabOverview'])
    expect(MSP_TABS.customers.tr).toBe(TR['msp.tabCustomers'])
    expect(MSP_TABS.templates.tr).toBe(TR['msp.tabTemplates'])
    expect(MSP_TABS.branding.tr).toBe(TR['msp.tabBranding'])
    expect(MSP_TABS.integrations.tr).toBe(TR['msp.tabIntegrations'])
    expect(MSP_TABS.activity.tr).toBe(TR['msp.tabActivity'])
  })
  it('TR facts use the exact catalog menu names (not ad-hoc translations)', () => {
    const allTr = SECTIONS.flatMap((s) => s.facts.tr).join('\n') + PLAYBOOKS.flatMap((p) => p.steps.tr).join('\n')
    for (const k of ['nav.campaigns', 'nav.targets', 'nav.templates', 'nav.training', 'nav.analytics', 'nav.compliance', 'nav.settings', 'nav.aiAutopilot', 'nav.aiBuilder', 'nav.aiRisk', 'nav.aiOrchestrator', 'nav.aiMicroTraining', 'nav.aiReportToSim', 'nav.aiVishing', 'nav.mspPortal', 'nav.leaderboard', 'nav.dashboard']) {
      expect(allTr, `TR KB never names ${k} = ${TR[k]}`).toContain(TR[k])
    }
    // the TR tab names
    for (const k of ['oset.tab.members', 'oset.tab.features', 'oset.tab.domains', 'oset.tab.billing', 'msp.tabOverview', 'msp.tabCustomers', 'msp.tabTemplates', 'msp.tabBranding', 'msp.tabIntegrations', 'msp.tabActivity']) {
      expect(allTr, `TR KB never names ${k} = ${TR[k]}`).toContain(TR[k])
    }
  })
})

describe('PS-MIA-KB coverage — every /ai/* screen has its own section', () => {
  const aiRoutes = appRoutes.filter((r) => r.startsWith('/ai'))
  it('there are 8 AI routes (/ai + 7 screens)', () => expect(aiRoutes.length).toBe(8))
  for (const r of aiRoutes) {
    it(`${r} → a dedicated ai-* section with ≥ 2 facts in each language`, () => {
      const s = SECTIONS.find((x) => x.area === 'ai' && x.routes.includes(r))
      expect(s, r).toBeTruthy()
      expect(s!.facts.en.length).toBeGreaterThanOrEqual(2)
      expect(s!.facts.tr.length).toBeGreaterThanOrEqual(2)
    })
  }
})

describe('PS-MIA-KB coverage — every capability section of docs/PHISHSIM-YETENEKLER-TR.md maps to a KB section', () => {
  const doc = read('docs/PHISHSIM-YETENEKLER-TR.md')
  const headings = Array.from(doc.matchAll(/^## (.+)$/gm)).map((m) => m[1].replace(/^[^\p{L}\p{N}]+/u, '').trim())
  // Doc heading (folded prefix) → KB section id(s). A heading added to the doc without an entry here fails.
  const MAP: Record<string, string[]> = {
    '60 saniyede phishsim': ['ai-autopilot', 'ai-builder', 'ai-risk', 'ai-micro-training', 'language', 'security-consent'],
    'bir bakista': ['ai-autopilot', 'campaigns', 'mia'],
    'yapay zeka otopilot': ['ai-autopilot'],
    'oltalama simulasyonu': ['campaigns', 'templates', 'targets'],
    'karanlik ag maruziyeti': ['dark-web'],
    'sms / smishing': ['sms-gateway', 'campaigns'],
    'bildirim eklentileri': ['reporting-addins', 'ai-report-to-sim'],
    'usb birakma': ['campaigns'],
    'anketler': ['surveys', 'training'],
    'politika onay': ['policy-ack', 'compliance'],
    'microsoft 365': ['directory-sync'],
    'google workspace': ['google-directory-sync'],
    'tek cumleyle kampanya': ['ai-builder'],
    'bildirimden simulasyona': ['ai-report-to-sim'],
    'farkindalik egitimi': ['training', 'gamification'],
    'aninda mikro-egitim': ['ai-micro-training'],
    'uyarlanabilir orkestrator': ['ai-orchestrator'],
    'sesli oltalama': ['ai-vishing'],
    'insan riski, analitik ve raporlama': ['ai-risk', 'analytics', 'dashboard'],
    'uyumluluk': ['compliance'],
    'msp / mssp': ['msp-portal', 'msp-whitelabel', 'msp-pricing'],
    'mia': ['mia'],
    'guvenlik sinirlari': ['security-consent'],
    'hesap guvenligi': ['security-2fa', 'api-tokens'],
    'cop kutusu': ['recycle-bin'],
    'gonderilmeyecekler': ['do-not-email'],
    'rapor disa aktarma': ['report-export'],
    'egitim sertifikalari': ['certificates'],
    'siem olay': ['siem-export'],
    'entegrasyonlar': ['msp-psa', 'setup-allowlist', 'targets', 'directory-sync', 'google-directory-sync'],
    'dil ve yerellestirme': ['language'],
    'fiyatlandirma': ['trial-billing'],
    'kurulum: 10 dakika': ['setup-register', 'setup-domain'],
    'gelistirici kosesi': ['ai-autopilot'],
    'durustluk notlari': ['security-consent', 'ai-vishing', 'compliance'],
  }
  it('the doc has headings (sanity)', () => expect(headings.length).toBeGreaterThan(15))
  for (const h of headings) {
    it(`"${h}" is mapped to existing KB section(s)`, () => {
      const key = Object.keys(MAP).find((k) => foldTurkish(h).startsWith(k))
      expect(key, `no KB mapping for doc heading "${h}" — add the feature to server/mia/knowledge/sections.ts`).toBeTruthy()
      for (const id of MAP[key!]) expect(SECTIONS.some((s) => s.id === id), `${id} missing`).toBe(true)
    })
  }
})

describe('PS-MIA-KB integrity — bilingual parity and no forbidden claims', () => {
  it('every section has EN+TR title, keywords and the same number of facts', () => {
    for (const s of SECTIONS) {
      expect(s.title.en.length, s.id).toBeGreaterThan(3)
      expect(s.title.tr.length, s.id).toBeGreaterThan(3)
      expect(s.keywords.en.length, s.id).toBeGreaterThanOrEqual(3)
      expect(s.keywords.tr.length, s.id).toBeGreaterThanOrEqual(3)
      expect(s.facts.en.length, `${s.id} facts parity`).toBe(s.facts.tr.length)
    }
    const ids = SECTIONS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('every playbook has EN+TR steps of equal count, numbered ≥ 2, and both tracks exist', () => {
    for (const p of PLAYBOOKS) {
      expect(p.steps.en.length, p.id).toBe(p.steps.tr.length)
      expect(p.steps.en.length, p.id).toBeGreaterThanOrEqual(2)
    }
    expect(PLAYBOOKS.filter((p) => p.track === 'retail').length).toBeGreaterThanOrEqual(8)
    expect(PLAYBOOKS.filter((p) => p.track === 'mssp').length).toBeGreaterThanOrEqual(8)
  })
  it('the KB never quotes a price number and never calls PhishSim certified', () => {
    const all = JSON.stringify(SECTIONS) + JSON.stringify(PLAYBOOKS)
    expect(all).not.toMatch(/\$\s?\d/)
    expect(all).not.toMatch(/\b(149|299|749|1,?499|99|179|399|990|1,?790|3,?990)\s?(\$|USD|dolar|\/mo|\/ay)/i)
    expect(all).not.toMatch(/PhishSim[^.]{0,40}\bsertifikalıdır\b/i)
    expect(all).not.toMatch(/\bwe are certified\b/i)
  })
})
