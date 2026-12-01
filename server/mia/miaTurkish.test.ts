import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { EN, TR } from '../../client/src/i18n/catalog'
import { getActivationState } from './miaChat'

// PS-MIA-TR: Mia is 100% Turkish for locale=tr — widget text, reply language, and voice. EN
// is unchanged. (Catalog EN/TR key parity, non-empty and placeholder parity are enforced globally
// by server/os/i18nCatalog.test.ts; here we assert the Mia-specific wiring.)
const read = (p: string) => readFileSync(p, 'utf8')

describe('PS-MIA-TR — Mia text is Turkish for tr, English unchanged', () => {
  it('mia.* catalog has real Turkish that differs from EN', () => {
    const sample: Record<string, string> = {
      'mia.title': 'Mia · Müşteri Başarısı',
      'mia.send': 'Gönder',
      'mia.placeholder': "Mia'ya her şeyi sorun…",
      'mia.thinking': 'Mia düşünüyor…',
    }
    for (const [k, v] of Object.entries(sample)) {
      expect(k in EN, `EN missing ${k}`).toBe(true)
      expect(TR[k]).toBe(v)
      expect(TR[k], `TR must differ from EN for ${k}`).not.toBe(EN[k])
    }
    // EN unchanged — the current English strings are preserved verbatim.
    expect(EN['mia.title']).toBe('Mia · Customer Success')
    expect(EN['mia.send']).toBe('Send')
    expect(EN['mia.greeting']).toBe("Hi! I'm Mia, your PhishSim AI guide 👋 I'll help you get your first phishing simulation live in about 10 minutes.")
  })

  it('MiaWidget routes its strings through the catalog and follows locale for STT + requests', () => {
    const w = read('client/src/components/MiaWidget.tsx')
    expect(w).toContain("import { useT, useLocale } from '@/i18n'")
    expect(w).toContain("t('mia.greeting')")
    expect(w).toContain("t('mia.placeholder')")
    expect(w).toContain("t('mia.send')")
    // speech recognition language follows the locale
    expect(w).toContain("rec.lang = locale === 'tr' ? 'tr-TR' : 'en-US'")
    // locale is sent to both the chat and the voice endpoints
    expect(w).toContain('body: JSON.stringify({ text, locale })')
    expect(w).toContain('locale,')
    expect(w).toContain('&locale=${locale}')
    // no leftover hardcoded English UI copy
    expect(w).not.toContain('Ask Mia anything…')
    expect(w).not.toContain('>Send</button>')
  })
})

describe('PS-MIA-TR — Mia replies in Turkish for tr (persona unchanged)', () => {
  it('the system prompt gains a Turkish-only language directive when locale=tr, and nothing for en', async () => {
    const src = read('server/mia/miaChat.ts')
    // directive is gated on input.locale === 'tr' and asks for Turkish while keeping the persona
    expect(src).toContain("input.locale === 'tr'")
    expect(src).toMatch(/Respond ONLY in natural, professional Turkish/)
    expect(src).toContain('${langDirective}')
    // en path contributes an empty string → the English system prompt is byte-for-byte unchanged
    expect(src).toContain("You are Mia, customer success specialist at PhishSim AI. Warm, practical, concise — never say you are an AI.${langDirective}")
    // fallback reply is localized
    expect(src).toContain("const fallback = input.locale === 'tr'")
  })

  it('activation copy is Turkish for tr and English for en (functional, no DB needed)', async () => {
    const en = await getActivationState(1, 'en')
    const tr = await getActivationState(1, 'tr')
    // same shape/role, only the language differs
    expect(en.label).toBe('Setup')
    expect(tr.label).toBe('Kurulum')
    expect(en.nextAction).toBe('Add employees under Targets')
    expect(tr.nextAction).toContain('çalışan ekleyin')
    // default param keeps English (EN callers unchanged)
    expect((await getActivationState(1)).label).toBe('Setup')
  })
})

describe('PS-MIA-TR — Mia voice: Turkish TTS for tr, English unchanged', () => {
  it('speak route uses a multilingual model + Turkish voice for tr, keeps turbo+default for en', () => {
    const r = read('server/mia/routes.ts')
    expect(r).toContain("const isTr = locale === 'tr'")
    expect(r).toContain("model_id: isTr ? 'eleven_multilingual_v2' : 'eleven_turbo_v2_5'")
    expect(r).toContain('isTr ? TR_VOICE : DEFAULT_VOICE')
    // Turkish voice id comes from env (existing config pattern) — never hardcoded/printed
    expect(r).toContain("process.env.ELEVENLABS_VOICE_ID_TR || DEFAULT_VOICE")
  })
})
