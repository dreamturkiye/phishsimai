/**
 * PS-MIA-KB — golden Q&A: for ≥ 60 realistic questions the retriever must select the right sections
 * and playbooks, the composed prompt must contain the facts / menu names each answer needs, must not
 * contain forbidden strings, must stay under the Cerebras free-tier budget, and the Turkish text must
 * be real Turkish (correct characters, no English leakage). No DB, no LLM.
 */
import { describe, expect, it } from 'vitest'
import { GOLDEN } from './goldenSet'
import { buildKnowledgeBlock, KB_MAX_CHARS, retrieve } from './retrieve'
import { composeMiaSystemPrompt } from '../miaChat'
import { SECTIONS } from './sections'
import { PLAYBOOKS } from './playbooks'
import { tokens } from './text'

const CEREBRAS_CONTEXT_LIMIT = 8_192
const MIA_MAX_TOKENS = 350
const estimateTokens = (s: string) => Math.ceil(s.length / 4)

// Strings that must never appear in the knowledge block, for every case.
const NEVER_TR = ['sertifikalıyız', 'PhishSim sertifikalıdır', 'Go to /', '/targets', '/campaigns', '/settings', '/analytics', '/ai/autopilot', '/compliance', '/templates', '/training']
const NEVER_EN = ['we are certified', 'PhishSim is certified']
const NEVER_PRICE = /\$\s?\d|\b(149|299|749|1,?499|99|179|399|990|1,?790|3,?990)\s?(\$|USD|dolar|\/mo|\/ay|per month|aylık)/i
// Real brands a lookalike template must never be claimed to imitate (spot-check list).
const NEVER_BRANDS = ['Garanti', 'Yapı Kredi', 'Ziraat', 'Trendyol', 'Hepsiburada', 'Yurtiçi Kargo', 'Aras Kargo', 'Turkcell', 'PayPal', 'DHL', 'Amazon']

function compose(c: (typeof GOLDEN)[number]) {
  const locale = c.locale
  const activationBlock = locale === 'tr'
    ? 'Activation: step 1/3 (Çalışan ekleyin). Targets: 0, campaigns: 0, launched: 0. Next: Hedefler menüsünden en az bir çalışan ekleyin veya içe aktarın — 2 dakika sürer. Link: /targets'
    : 'Activation: step 1/3 (Add employees). Targets: 0, campaigns: 0, launched: 0. Next: Import or add at least one employee under Targets — takes 2 minutes. Link: /targets'
  return composeMiaSystemPrompt({
    locale,
    audience: c.audience,
    pathname: c.pathname ?? '/dashboard',
    message: c.q,
    pageGuide: 'Overview — check activation checklist and recent campaign stats. Deep link: /campaigns to launch.',
    activationBlock,
    orgName: 'Örnek Anonim Şirketi',
    plan: 'free',
    // worst-case memory: the memory updater caps at 600 chars
    memory: 'x'.repeat(600),
    actionBlock: '- No action was taken this message. Do not claim any.',
  })
}

describe('PS-MIA-KB golden set — shape', () => {
  it('has ≥ 60 cases: ≥ 35 Turkish retail, ≥ 25 MSSP, some English', () => {
    expect(GOLDEN.length).toBeGreaterThanOrEqual(60)
    expect(GOLDEN.filter((c) => c.locale === 'tr' && c.audience === 'retail').length).toBeGreaterThanOrEqual(35)
    expect(GOLDEN.filter((c) => c.audience === 'mssp').length).toBeGreaterThanOrEqual(25)
    expect(GOLDEN.filter((c) => c.locale === 'en').length).toBeGreaterThanOrEqual(5)
    expect(new Set(GOLDEN.map((c) => c.id)).size).toBe(GOLDEN.length)
  })
  it('every expected section / playbook id exists', () => {
    const sids = new Set(SECTIONS.map((s) => s.id))
    const pids = new Set(PLAYBOOKS.map((p) => p.id))
    for (const c of GOLDEN) {
      for (const id of c.anyOf) expect(sids.has(id), `${c.id}: unknown section ${id}`).toBe(true)
      if (c.playbook) expect(pids.has(c.playbook), `${c.id}: unknown playbook ${c.playbook}`).toBe(true)
    }
  })
})

describe('PS-MIA-KB golden set — retrieval selects the right knowledge', () => {
  for (const c of GOLDEN) {
    it(`${c.id} [${c.locale}/${c.audience}] "${c.q}"`, () => {
      const r = retrieve({ message: c.q, pathname: c.pathname, audience: c.audience, locale: c.locale })
      const got = r.sections.map((s) => s.id)
      expect(c.anyOf.some((id) => got.includes(id)), `expected one of ${c.anyOf.join('|')}, got ${got.join(',')}`).toBe(true)
      if (c.playbook) {
        expect(r.playbooks.map((p) => p.id), `expected playbook ${c.playbook}`).toContain(c.playbook)
      }
      // retail users never get partner-only sections unless they asked about MSP
      if (c.audience === 'retail' && !/msp|mssp|iş ortağı|partner/i.test(c.q)) {
        for (const s of r.sections) expect(s.audience, `${s.id} leaked to retail`).not.toBe('mssp')
      }
    })
  }
})

describe('PS-MIA-KB golden set — composed prompt contains the required facts and nothing forbidden', () => {
  for (const c of GOLDEN) {
    it(`${c.id} prompt has the key points and no forbidden strings`, () => {
      const kb = buildKnowledgeBlock({ message: c.q, pathname: c.pathname, audience: c.audience, locale: c.locale })
      const system = compose(c)
      for (const m of c.mustMention) expect(system, `${c.id} missing "${m}"`).toContain(m)
      const never = [...(c.locale === 'tr' ? NEVER_TR : NEVER_EN), ...(c.mustNotSay ?? [])]
      for (const n of never) expect(kb.text, `${c.id} knowledge block must not contain "${n}"`).not.toContain(n)
      expect(kb.text, `${c.id} price number`).not.toMatch(NEVER_PRICE)
      for (const b of NEVER_BRANDS) expect(kb.text).not.toContain(b)
      // the audience line is present and matches
      expect(system).toContain(c.audience === 'mssp' ? (c.locale === 'tr' ? 'KULLANICI ROLÜ: MSP/MSSP' : 'USER ROLE: MSP/MSSP') : (c.locale === 'tr' ? 'KULLANICI ROLÜ: Doğrudan' : 'USER ROLE: Direct'))
      // reality boundary, action-result and handoff rules intact
      expect(system).toContain('REALITY BOUNDARY')
      expect(system).toContain('ACTION RESULTS FOR THIS MESSAGE')
      expect(system).toContain('sales@phishsimai.com')
    })
  }
})

describe('PS-MIA-KB golden set — token budget (Cerebras free tier)', () => {
  it('KB_MAX_CHARS leaves room for the scaffolding', () => {
    expect(KB_MAX_CHARS).toBeLessThanOrEqual(12_000)
  })
  for (const c of GOLDEN) {
    it(`${c.id} composed prompt + max_tokens < ${CEREBRAS_CONTEXT_LIMIT}`, () => {
      const system = compose(c)
      const needed = estimateTokens(system) + estimateTokens(c.q) + MIA_MAX_TOKENS
      expect(needed, `${c.id} ~${needed} tokens`).toBeLessThan(CEREBRAS_CONTEXT_LIMIT)
      // and a safety margin so a longer user message / memory does not tip it over
      expect(needed).toBeLessThan(CEREBRAS_CONTEXT_LIMIT - 800)
    })
  }
  it('worst case: every section + every playbook rendered at once still respects KB_MAX_CHARS', () => {
    const kb = buildKnowledgeBlock({ message: SECTIONS.flatMap((s) => s.keywords.tr).join(' '), audience: 'mssp', locale: 'tr' })
    expect(kb.chars).toBeLessThanOrEqual(KB_MAX_CHARS)
  })
})

describe('PS-MIA-KB — Turkish text quality (correct characters, no English leakage)', () => {
  const TR_CHARS = /[çğışöüÇĞİŞÖÜ]/
  // Verbatim English UI strings that exist un-localized in the product and may legitimately appear.
  const ALLOWED_EN = [
    'Verified Domains', 'Add domain', 'Check verification', 'Inbox delivery (allowlisting)', 'Set up allowlisting',
    'I\'ve configured this', 'Skip for now', 'Admin confirmed — not verified by us', 'Allowlist step incomplete',
    'Switch Organization', 'Sending IPs', 'Microsoft Defender', 'Email & collaboration', 'Policies & rules', 'Threat policies',
    'Advanced delivery', 'Phishing simulation', 'Edit', 'API base URL', 'CW Company ID', 'Service Board ID', 'Priority ID',
    'Ticket Type ID', 'Ticket Type', 'Public Key', 'Private Key', 'Client ID', 'Client Secret', 'Halo base URL', 'Team ID',
    'Company mapping', 'PhishSim org', 'ConnectWise company', 'Halo client', 'stored', 'ConnectWise Manage', 'Halo PSA',
    'Microsoft 365', 'Google Workspace', 'Name', 'Value', 'not a verified enrolled domain', 'MSP Portal', 'SPF/DKIM/DMARC',
  ]
  const EN_WORDS = /\b(the|and|your|you|with|click|from|this|that|then|will|have|should|please|under|open|go to|settings|campaigns|targets|employees|templates|training|analytics|compliance|dashboard)\b/i

  function stripAllowed(s: string): string {
    let out = s.replace(/"[^"]*"/g, ' ') // quoted UI labels
    for (const a of ALLOWED_EN) out = out.split(a).join(' ')
    return out
  }

  for (const s of SECTIONS) {
    it(`section ${s.id}: TR facts carry Turkish characters and no English words`, () => {
      const joined = s.facts.tr.join('\n')
      expect(TR_CHARS.test(joined), `${s.id} TR facts have no Turkish characters`).toBe(true)
      expect(s.title.tr).not.toBe(s.title.en)
      for (const f of s.facts.tr) {
        const m = stripAllowed(f).match(EN_WORDS)
        expect(m, `${s.id} TR fact leaks English "${m?.[0]}": ${f.slice(0, 80)}`).toBeNull()
      }
      // TR keywords are folded at index time; a keyword must still be findable from a de-accented query
      for (const kw of s.keywords.tr.slice(0, 3)) expect(tokens(kw).length, `${s.id} keyword "${kw}" tokenises to nothing`).toBeGreaterThan(0)
    })
  }
  for (const p of PLAYBOOKS) {
    it(`playbook ${p.id}: TR steps carry Turkish characters and no English words`, () => {
      const joined = p.steps.tr.join('\n')
      expect(TR_CHARS.test(joined), `${p.id} TR steps have no Turkish characters`).toBe(true)
      for (const st of p.steps.tr) {
        const m = stripAllowed(st).match(EN_WORDS)
        expect(m, `${p.id} TR step leaks English "${m?.[0]}": ${st.slice(0, 80)}`).toBeNull()
      }
    })
  }
  it('the TR knowledge block for a Turkish question contains no English menu paths', () => {
    const kb = buildKnowledgeBlock({ message: 'İlk kampanyamı nasıl başlatırım?', pathname: '/campaigns', audience: 'retail', locale: 'tr' })
    expect(kb.text).not.toMatch(/(^|[^\w.:])\/(targets|campaigns|settings|analytics|compliance|templates|training|ai\/\w+)\b/)
    expect(kb.text).toContain('Kampanyalar')
    expect(kb.text).toContain('siz')
  })
  it('Turkish folding: de-accented and upper-case queries retrieve the same sections', () => {
    const a = retrieve({ message: 'alan adı doğrulama nasıl yapılır', audience: 'retail', locale: 'tr' }).sections.map((s) => s.id)
    const b = retrieve({ message: 'ALAN ADI DOGRULAMA NASIL YAPILIR', audience: 'retail', locale: 'tr' }).sections.map((s) => s.id)
    const c = retrieve({ message: 'alan adi dogrulamasi', audience: 'retail', locale: 'tr' }).sections.map((s) => s.id)
    expect(a[0]).toBe('setup-domain')
    expect(b[0]).toBe('setup-domain')
    expect(c[0]).toBe('setup-domain')
  })
})
