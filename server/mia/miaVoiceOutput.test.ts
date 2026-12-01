import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// PS-MIA-VOICE-OUT: Mia speaks her replies (voice OUTPUT). The endpoint already existed; the widget
// now actually PLAYS the audio with correct autoplay-unlock handling, a persisted mute toggle, a
// per-message replay/stop control, and silent fallback to text. Playback is browser-only, so these
// are source-contract assertions on the widget + the locale-correct speak route.
const W = readFileSync('client/src/components/MiaWidget.tsx', 'utf8')
const ROUTES = readFileSync('server/mia/routes.ts', 'utf8')

describe('PS-MIA-VOICE-OUT — Mia plays her voice, with autoplay unlock + mute + replay', () => {
  it('a single persistent <audio> element is primed inside a user gesture (autoplay policy)', () => {
    expect(W).toContain('<audio ref={audioRef}')          // one reused element, not new Audio() per reply
    expect(W).toContain('const unlockAudio = useCallback')
    expect(W).toContain('SILENT_WAV')                      // primed with a silent clip during the gesture
    expect(W).toContain('unlockedRef')
    // priming happens on the send gesture AND the hold-to-talk gesture, gated on voiceOn
    expect(W).toContain('if (voiceOn) unlockAudio()')
  })

  it('auto-speaks each reply only when voice is ON; toggle is persisted in localStorage', () => {
    expect(W).toContain("const VOICE_KEY = 'mia_voice'")
    expect(W).toContain("localStorage.getItem(VOICE_KEY) !== 'off'") // default ON
    expect(W).toContain("localStorage.setItem(VOICE_KEY, voiceOn ? 'on' : 'off')")
    // reply auto-speak is gated by the toggle
    expect(W).toContain('if (voiceOn) void playText(reply, null)')
    // header mute control exists
    expect(W).toContain('aria-pressed={voiceOn}')
  })

  it('per-message replay + stop controls and a speaking indicator exist', () => {
    expect(W).toContain('playingIdx === i ? stopAudio() : playText(m.text, i)')
    expect(W).toContain("ring === 'speaking'")             // subtle speaking state in header
    expect(W).toContain("t('mia.speaking')")
    expect(W).toContain('const stopAudio = useCallback')
    // closing the widget stops any playback
    expect(W).toContain('stopAudio(); setOpen(false)')
  })

  it('robust: never overlaps playback, guards empty audio, and fails silently to text-only', () => {
    // stop current before starting new (no overlap)
    expect(W).toMatch(/try \{ a\.pause\(\) \} catch \{[^}]*\} \/\/ never overlap/)
    // empty/zero-byte audio is treated as "no voice", not an error
    expect(W).toContain('blob.size === 0')
    // the whole play path is wrapped so a TTS failure cannot break the chat
    expect(W).toMatch(/catch \{\s*\/\/ autoplay blocked[\s\S]*setRing\('idle'\); setPlayingIdx\(null\)/)
    // request still carries the locale so the server picks the right voice/model
    expect(W).toContain('body: JSON.stringify({ text, locale })')
  })

  it('the speak route picks the Turkish voice + multilingual model for tr, English voice for en', () => {
    expect(ROUTES).toContain("const isTr = locale === 'tr'")
    expect(ROUTES).toContain("model_id: isTr ? 'eleven_multilingual_v2' : 'eleven_turbo_v2_5'")
    expect(ROUTES).toContain('isTr ? TR_VOICE : DEFAULT_VOICE')
    // voice id from env, api key from existing config — never hardcoded/printed
    expect(ROUTES).toContain('process.env.ELEVENLABS_VOICE_ID_TR || DEFAULT_VOICE')
    expect(ROUTES).toContain('process.env.ELEVENLABS_API_KEY')
  })
})
