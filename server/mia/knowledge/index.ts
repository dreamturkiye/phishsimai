/**
 * PS-MIA-KB — public surface of Mia's knowledge base.
 */
export type { Audience, KbSection, Playbook, Locale } from './types'
export { SECTIONS, SECTION_BY_ID } from './sections'
export { PLAYBOOKS, PLAYBOOK_BY_ID } from './playbooks'
export { NAV, SETTINGS_TABS, MSP_TABS, menuMapLine, menuPath, navLabel } from './nav'
export { buildKnowledgeBlock, retrieve, KB_MAX_CHARS, MAX_SECTIONS, MAX_PLAYBOOKS } from './retrieve'
export { detectAudience, audienceFromSignals } from './audience'
export { foldTurkish, tokens, phraseKey } from './text'
