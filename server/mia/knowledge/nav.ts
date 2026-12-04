/**
 * PS-MIA-KB — the sidebar menu map Mia guides by. Values MIRROR client/src/i18n/catalog.ts `nav.*`
 * (the server bundle does not import client code at runtime); server/mia/knowledge/coverage.test.ts
 * asserts this table equals the catalog, so a renamed menu item fails the build here.
 *
 * Order = sidebar order (AppLayout.tsx navItems). `group` = parent group label key.
 */
import type { Locale } from './types'

export interface NavEntry {
  key: string
  route: string
  en: string
  tr: string
  /** Parent group nav key (e.g. "nav.ai" for the AI children). */
  group?: string
  /** Only shown for registered MSP partners (AppLayout `isMsp`). */
  mspOnly?: boolean
}

export const NAV: NavEntry[] = [
  { key: 'nav.campaigns', route: '/campaigns', en: 'Campaigns', tr: 'Kampanyalar' },
  { key: 'nav.dashboard', route: '/dashboard', en: 'Dashboard', tr: 'Panel' },
  { key: 'nav.ai', route: '/ai', en: 'AI', tr: 'Yapay Zekâ' },
  { key: 'nav.aiAutopilot', route: '/ai/autopilot', en: 'AI Autopilot', tr: 'Yapay Zekâ Otopilot', group: 'nav.ai' },
  { key: 'nav.aiBuilder', route: '/ai/campaign-builder', en: 'Campaign Builder', tr: 'Kampanya Oluşturucu', group: 'nav.ai' },
  { key: 'nav.aiRisk', route: '/ai/risk', en: 'Human Risk', tr: 'İnsan Riski', group: 'nav.ai' },
  { key: 'nav.aiOrchestrator', route: '/ai/orchestrator', en: 'Adaptive Orchestrator', tr: 'Uyarlanabilir Orkestratör', group: 'nav.ai' },
  { key: 'nav.aiMicroTraining', route: '/ai/micro-training', en: 'Micro-Training', tr: 'Mikro Eğitim', group: 'nav.ai' },
  { key: 'nav.aiReportToSim', route: '/ai/report-to-sim', en: 'Report-to-Simulation', tr: 'Rapordan Simülasyon', group: 'nav.ai' },
  { key: 'nav.aiVishing', route: '/ai/vishing', en: 'Vishing', tr: 'Sesli Oltalama', group: 'nav.ai' },
  { key: 'nav.phishing', route: '/campaigns', en: 'Phishing', tr: 'Oltalama' },
  { key: 'nav.templates', route: '/templates', en: 'Templates', tr: 'Şablonlar', group: 'nav.phishing' },
  { key: 'nav.targets', route: '/targets', en: 'Targets', tr: 'Hedefler', group: 'nav.phishing' },
  { key: 'nav.training', route: '/training', en: 'Training', tr: 'Eğitim', group: 'nav.phishing' },
  { key: 'nav.surveys', route: '/surveys', en: 'Surveys', tr: 'Anketler', group: 'nav.phishing' },
  { key: 'nav.policy', route: '/policy', en: 'Policy Sign-off', tr: 'Politika Onayı', group: 'nav.phishing' },
  { key: 'nav.leaderboard', route: '/gamification', en: 'Leaderboard', tr: 'Lider Tablosu', group: 'nav.phishing' },
  { key: 'nav.analytics', route: '/analytics', en: 'Analytics', tr: 'Analitik' },
  { key: 'nav.compliance', route: '/compliance', en: 'Compliance', tr: 'Uyumluluk' },
  { key: 'nav.settings', route: '/settings', en: 'Settings', tr: 'Ayarlar' },
  { key: 'nav.mspPortal', route: '/msp', en: 'MSP Portal', tr: 'MSP Portalı', mspOnly: true },
]

/** Settings tabs (catalog `oset.tab.*`) — referenced by many playbooks, so they live here. */
export const SETTINGS_TABS = {
  general: { en: 'General', tr: 'Genel' },
  members: { en: 'Members', tr: 'Üyeler' },
  features: { en: 'Features', tr: 'Özellikler' },
  domains: { en: 'Domains', tr: 'Alan Adları' },
  billing: { en: 'Billing', tr: 'Faturalandırma' },
} as const

/** MSP Portal tabs (catalog `msp.tab*`). */
export const MSP_TABS = {
  overview: { en: 'Overview', tr: 'Genel Bakış' },
  customers: { en: 'Customers', tr: 'Müşteriler' },
  templates: { en: 'Template Library', tr: 'Şablon Kütüphanesi' },
  branding: { en: 'White-Label', tr: 'Markaya Özel' },
  integrations: { en: 'Integrations', tr: 'Entegrasyonlar' },
  activity: { en: 'Activity Log', tr: 'Etkinlik Günlüğü' },
} as const

export function navLabel(key: string, locale: Locale): string {
  const e = NAV.find((n) => n.key === key)
  if (!e) return key
  return locale === 'tr' ? e.tr : e.en
}

/** "Yapay Zekâ → Yapay Zekâ Otopilot" style breadcrumb for a route, or the plain label. */
export function menuPath(route: string, locale: Locale): string {
  const e = NAV.find((n) => n.route === route && !(n.key === 'nav.phishing'))
  if (!e) return route
  const own = locale === 'tr' ? e.tr : e.en
  if (e.group) return `${navLabel(e.group, locale)} → ${own}`
  return own
}

/** Compact one-line menu map for the always-on core of the prompt. */
export function menuMapLine(locale: Locale, audience: 'retail' | 'mssp'): string {
  const tr = locale === 'tr'
  const top = NAV.filter((n) => !n.group && n.key !== 'nav.phishing' && n.key !== 'nav.ai' && (!n.mspOnly || audience === 'mssp'))
    .map((n) => (tr ? n.tr : n.en))
  const ai = NAV.filter((n) => n.group === 'nav.ai').map((n) => (tr ? n.tr : n.en))
  const ph = NAV.filter((n) => n.group === 'nav.phishing').map((n) => (tr ? n.tr : n.en))
  const aiLabel = navLabel('nav.ai', locale)
  const phLabel = navLabel('nav.phishing', locale)
  return tr
    ? `Sol menü: ${top.join(', ')}. "${aiLabel}" grubu altında: ${ai.join(', ')}. "${phLabel}" grubu altında: ${ph.join(', ')}. Sağ üstte EN/TR dil anahtarı.`
    : `Sidebar: ${top.join(', ')}. Under the "${aiLabel}" group: ${ai.join(', ')}. Under the "${phLabel}" group: ${ph.join(', ')}. EN/TR language toggle top-right.`
}
