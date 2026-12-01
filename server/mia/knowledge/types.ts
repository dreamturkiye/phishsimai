/**
 * PS-MIA-KB — Mia's product knowledge base: shared types.
 *
 * Every fact in this module is derived from the product as it exists in the repo (routes in
 * client/src/App.tsx, nav in AppLayout.tsx, labels in client/src/i18n/catalog.ts, pages, server/ai/*,
 * docs/PHISHSIM-YETENEKLER-TR.md). If a feature is not in the code it is NOT in this knowledge base —
 * Mia's REALITY BOUNDARY only permits her to state what is listed in her prompt.
 */

export type Locale = 'en' | 'tr'

/** Who Mia is talking to. Retail = a direct SME administrator; mssp = an MSP/MSSP partner. */
export type Audience = 'retail' | 'mssp'

export type Bilingual = { en: string; tr: string }
export type BilingualList = { en: string[]; tr: string[] }

export type KbArea =
  | 'setup'
  | 'campaigns'
  | 'targets'
  | 'templates'
  | 'training'
  | 'analytics'
  | 'compliance'
  | 'ai'
  | 'msp'
  | 'settings'
  | 'language'
  | 'mia'
  | 'billing'
  | 'security'
  | 'public'

export interface KbSection {
  /** Stable id, e.g. "ai-autopilot". */
  id: string
  area: KbArea
  title: Bilingual
  /**
   * App routes this section documents (exact pathnames from App.tsx, with :params kept verbatim).
   * Used for (a) page-aware retrieval and (b) the coverage test: every route must be documented.
   */
  routes: string[]
  /** Sidebar nav keys (catalog `nav.*`) this section documents — coverage test: every nav label. */
  navKeys: string[]
  /** Retrieval keywords (lower-case; Turkish keywords are folded at index time, so write them naturally). */
  keywords: BilingualList
  /** Which audience this section is primarily for; 'all' = both. */
  audience: Audience | 'all'
  /** Short facts, one per line. Each line is a claim Mia may make. Keep them terse: budget matters. */
  facts: BilingualList
}

export type PlaybookTrack = 'retail' | 'mssp'

export interface Playbook {
  id: string
  track: PlaybookTrack
  title: Bilingual
  routes: string[]
  keywords: BilingualList
  /** Numbered steps, by menu name. TR steps use Turkish menu names only (no English /paths). */
  steps: BilingualList
}
