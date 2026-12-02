/**
 * PS-MIA-KB — retrieval-lite. Picks the handful of KB sections + playbooks that matter for THIS
 * message and composes a bounded knowledge block for Mia's system prompt.
 *
 * Signals (all deterministic, no LLM):
 *   • current page (pathname → section.routes / playbook.routes)
 *   • keyword / intent match against the question (Turkish-folded, light-stemmed tokens)
 *   • audience (retail | mssp) — mssp sections are suppressed for retail users unless asked for
 *   • locale — only the matching language's text is emitted
 *
 * Budget: Cerebras free tier is 8,192 tokens for prompt + completion. llmChat estimates ~4 chars per
 * token. miaChat's fixed scaffolding (persona, reality boundary, activation, action block, memory) is
 * ≈ 5k chars, max_tokens is 350, so the knowledge block is capped at KB_MAX_CHARS and the whole
 * prompt stays comfortably inside the cap (asserted by golden.test.ts). An oversize prompt would not
 * break anything — llmComplete skips Cerebras and pays DeepInfra — but it would cost money per message.
 */
import { PLAYBOOKS } from './playbooks'
import { SECTIONS } from './sections'
import { menuMapLine } from './nav'
import { phraseKey, tokens } from './text'
import type { Audience, KbSection, Locale, Playbook } from './types'

export const KB_MAX_CHARS = 12_000
export const MAX_SECTIONS = 4
export const MAX_PLAYBOOKS = 2

type Indexed<T> = {
  item: T
  /** Folded single-token keywords. */
  words: Set<string>
  /** Folded multi-word keyword phrases ("alan adi dogrula"). */
  phrases: string[]
}

function indexKeywords<T extends { keywords: { en: string[]; tr: string[] }; title: { en: string; tr: string } }>(item: T): Indexed<T> {
  const words = new Set<string>()
  const phrases: string[] = []
  const all = [...item.keywords.en, ...item.keywords.tr, item.title.en, item.title.tr]
  for (const kw of all) {
    const toks = tokens(kw)
    for (const t of toks) words.add(t)
    if (toks.length > 1) phrases.push(toks.join(' '))
  }
  return { item, words, phrases }
}

const SECTION_INDEX: Indexed<KbSection>[] = SECTIONS.map(indexKeywords)
const PLAYBOOK_INDEX: Indexed<Playbook>[] = PLAYBOOKS.map(indexKeywords)

// Generic words that appear in the keyword lists of many sections and carry no intent on their own
// (stored in stemmed form so they compare equal to query tokens).
const LOW_SIGNAL = new Set(
  ['ayarlar', 'settings', 'sayfa', 'page', 'ekran', 'screen', 'menü', 'phishsim', 'ai', 'yapay', 'zekâ', 'müşteri', 'customer', 'client', 'msp', 'portal', 'kuruluş', 'organization', 'e-posta', 'email']
    .flatMap((w) => tokens(w)),
)

function normalisePath(pathname: string): string {
  const p = pathname.split('?')[0].split('#')[0]
  if (/^\/campaigns\/[^/]+$/.test(p)) return '/campaigns/:id'
  if (/^\/invite\/[^/]+$/.test(p)) return '/invite/:token'
  if (/^\/blog\/[^/]+$/.test(p)) return '/blog/:slug'
  return p.length > 1 ? p.replace(/\/$/, '') : p
}

function prefixHit(t: string, words: Set<string>): boolean {
  // Agglutination safety net: "başla" ~ "başladım" ~ "başlamalıyım". Needs ≥ 5 shared leading chars.
  if (t.length < 5) return false
  for (const w of words) {
    if (w.length < 5) continue
    if (w.startsWith(t) || t.startsWith(w)) return true
  }
  return false
}

function scoreKeywords(q: { toks: string[]; set: Set<string>; phrase: string }, ix: Indexed<unknown>): number {
  let score = 0
  for (const t of q.toks) {
    if (ix.words.has(t)) score += LOW_SIGNAL.has(t) ? 0.5 : 2
    else if (!LOW_SIGNAL.has(t) && prefixHit(t, ix.words)) score += 1
  }
  for (const ph of ix.phrases) {
    if (q.phrase.includes(ph)) score += 4 // exact multi-word intent ("alan adi dogrula", "turn on autopilot")
  }
  return score
}

export interface Retrieval {
  sections: KbSection[]
  playbooks: Playbook[]
  /** Debug: id → score for everything considered. */
  scores: Record<string, number>
}

export function retrieve(opts: { message: string; pathname?: string; audience: Audience; locale: Locale }): Retrieval {
  const toks = tokens(opts.message)
  const q = { toks, set: new Set(toks), phrase: phraseKey(opts.message) }
  const path = normalisePath(opts.pathname ?? '/dashboard')
  const scores: Record<string, number> = {}

  // Did they explicitly ask about the partner side? Then mssp sections are fair game even for retail.
  const asksMsp = /\b(msp|mssp|partner|is ortag|bayi|musteri kirac|white.?label|beyaz etiket|markaya ozel|psa|connectwise|halo)\b/.test(q.phrase) ||
    q.toks.some((t) => ['msp', 'mssp', 'partner', 'bayi', 'psa', 'connectwise', 'halo'].includes(t))

  const sectionScored = SECTION_INDEX.map((ix) => {
    const kw = scoreKeywords(q, ix)
    let s = kw
    // Page affinity is a tie-breaker, never a substitute for intent: it only counts when the question
    // actually touches the section (kw > 0). Otherwise every section sharing the page (all msp-* share
    // /msp) would outrank the one the user asked about.
    if (ix.item.routes.includes(path)) s += kw > 0 ? 2 : 0
    if (ix.item.audience === 'mssp') {
      if (opts.audience === 'mssp') s += kw > 0 ? 0.5 : 0
      else if (!asksMsp) s -= 100 // never surface partner-only material to a retail admin unprompted
    }
    scores[ix.item.id] = s
    return { item: ix.item, s }
  })

  const playbookScored = PLAYBOOK_INDEX.map((ix) => {
    const kw = scoreKeywords(q, ix)
    let s = kw
    if (ix.item.routes.includes(path)) s += kw > 0 ? 1.5 : 0
    if (ix.item.track === opts.audience) s += kw > 0 ? 1 : 0
    else if (ix.item.track === 'mssp' && !asksMsp) s -= 100
    scores[ix.item.id] = s
    return { item: ix.item, s }
  })

  // How-to intent boosts playbooks over sections.
  const howTo = /\b(how|nasil|adim|steps?|step by step|walk me|yapar|yapilir|yapabilirim|ederim|edebilirim|kurar|baslat|olustur|ekle|ac|aktar|baglan)/.test(q.phrase) ||
    /nasıl|adım|how/i.test(opts.message)

  const pickedSections = sectionScored
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, MAX_SECTIONS)
    .map((x) => x.item)

  // Always keep the page's own section if the question is vague (no keyword hits at all).
  if (pickedSections.length === 0) {
    const pageSec = SECTIONS.find((s) => s.routes.includes(path) && (s.audience === 'all' || s.audience === opts.audience))
    if (pageSec) pickedSections.push(pageSec)
  }

  const pickedPlaybooks = playbookScored
    .filter((x) => x.s >= (howTo ? 2 : 4))
    .sort((a, b) => b.s - a.s)
    .slice(0, MAX_PLAYBOOKS)
    .map((x) => x.item)

  return { sections: pickedSections, playbooks: pickedPlaybooks, scores }
}

function renderSection(s: KbSection, locale: Locale): string {
  const title = locale === 'tr' ? s.title.tr : s.title.en
  const facts = locale === 'tr' ? s.facts.tr : s.facts.en
  return `### ${title}\n${facts.map((f) => `- ${f}`).join('\n')}`
}

function renderPlaybook(p: Playbook, locale: Locale): string {
  const title = locale === 'tr' ? p.title.tr : p.title.en
  const steps = locale === 'tr' ? p.steps.tr : p.steps.en
  const head = locale === 'tr' ? 'ADIM ADIM' : 'HOW-TO'
  return `### ${head}: ${title}\n${steps.map((st, i) => `${i + 1}. ${st}`).join('\n')}`
}

function coreBlock(locale: Locale, audience: Audience): string {
  const tr = locale === 'tr'
  const role = audience === 'mssp'
    ? (tr
        ? 'KULLANICI ROLÜ: MSP/MSSP iş ortağı (birden çok müşteri kuruluşu yönetir). Örnekleri ve "sonraki adım" önerilerini iş ortağı akışına göre verin: MSP Portalı, müşteri kiracıları, markaya özel, PSA.'
        : 'USER ROLE: MSP/MSSP partner (manages multiple client organizations). Tailor examples and the suggested next step to the partner flow: MSP Portal, client tenants, white-label, PSA.')
    : (tr
        ? 'KULLANICI ROLÜ: Doğrudan müşteri yöneticisi (kendi kuruluşu için KOBİ yöneticisi). İş ortağı/MSP akışından söz etmeyin; sorulmadıkça MSP Portalı\'na yönlendirmeyin.'
        : 'USER ROLE: Direct (retail) SME administrator running their own organization. Do not bring up the partner/MSP flow or the MSP Portal unless they ask.')
  const pricing = tr
    ? 'FİYAT KURALI: Hiçbir fiyat rakamı söylemeyin. Politika: 30 gün ücretsiz deneme, kredi kartı gerekmez, istediğiniz zaman iptal; kademeler 50 / 100 / 250 kullanıcı + özel teklif; aylık veya yıllık, yıllık = 10 ay (2 ay hediye). Rakam için web sitesindeki fiyatlandırma bölümüne ve Ayarlar → Faturalandırma\'ya yönlendirin.'
    : 'PRICING RULE: never state a price number. Policy: 30-day free trial, no credit card, cancel anytime; tiers 50 / 100 / 250 users + custom offer; monthly or annual, annual = 10 months (2 months free). For numbers point to the pricing section on the website and Settings → Billing.'
  const honesty = tr
    ? 'DÜRÜSTLÜK: PhishSim "sertifikalı" değildir ve sertifika vermez — kanıt üretir. Şablonlar gerçek marka kullanmaz (kurgusal taklit markalar). Gerçek kimlik bilgileri asla saklanmaz. Google Workspace izin listesi yönergesi henüz yok. SMS, kuruluşun kendi ağ geçidiyle (Netgsm/İleti Merkezi) gönderilir; Otopilot kendi başına çalışırken SMS planları e-posta ile iletilir. Vishing için telefon çevirme altyapısı yok.'
    : 'HONESTY: PhishSim is not "certified" and does not certify — it produces evidence. Templates never use real brands (invented lookalikes). Real credentials are never stored. Google Workspace allowlist instructions are not published yet. SMS sends through the org\'s own gateway (Netgsm/İleti Merkezi); an autonomous Autopilot SMS plan falls back to e-mail. Vishing has no phone-dialling infrastructure.'
  return [menuMapLine(locale, audience), role, pricing, honesty].join('\n')
}

export interface KnowledgeBlock {
  text: string
  sectionIds: string[]
  playbookIds: string[]
  chars: number
}

/**
 * Compose the knowledge block: always-on core + the retrieved sections/playbooks, trimmed to the
 * character budget (whole items are dropped from the tail; never cut mid-fact).
 */
export function buildKnowledgeBlock(opts: {
  message: string
  pathname?: string
  audience: Audience
  locale: Locale
  maxChars?: number
}): KnowledgeBlock {
  const max = opts.maxChars ?? KB_MAX_CHARS
  const { sections, playbooks } = retrieve(opts)
  const tr = opts.locale === 'tr'
  const header = tr
    ? 'ÜRÜN BİLGİ TABANI (yalnızca burada yazanları söyleyebilirsiniz; menü adlarını aynen kullanın):'
    : 'PRODUCT KNOWLEDGE BASE (you may only state what is written here; use the menu names verbatim):'
  const parts: string[] = [header, coreBlock(opts.locale, opts.audience)]
  const sectionIds: string[] = []
  const playbookIds: string[] = []
  let used = parts.join('\n\n').length

  // Playbooks first (they are the direct answer to a how-to), then sections.
  for (const p of playbooks) {
    const txt = renderPlaybook(p, opts.locale)
    if (used + txt.length + 2 > max) continue
    parts.push(txt); used += txt.length + 2; playbookIds.push(p.id)
  }
  for (const s of sections) {
    const txt = renderSection(s, opts.locale)
    if (used + txt.length + 2 > max) continue
    parts.push(txt); used += txt.length + 2; sectionIds.push(s.id)
  }
  const text = parts.join('\n\n')
  return { text, sectionIds, playbookIds, chars: text.length }
}
