'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useLocation } from 'wouter'
import { useT, useLocale } from '@/i18n'

export interface MiaWidgetProps {
  orgId: number
  orgName?: string
  hidden?: boolean
}

type RingState = 'idle' | 'listening' | 'thinking' | 'speaking'
type Msg = { role: 'mia' | 'user'; text: string }

interface ActivationState {
  step: number
  totalSteps: number
  label: string
  targetCount: number
  campaignCount: number
  launchedCount: number
  activated: boolean
  nextAction: string
  nextLink: string
}

const RING: Record<RingState, string> = {
  idle: '#8FB8FF',
  listening: '#ef4444',
  thinking: '#eab308',
  speaking: '#22c55e',
}

const PRIMARY = '#8FB8FF'

// A tiny silent clip used to UNLOCK audio playback inside a user gesture (browser autoplay policy):
// playing real TTS happens after async fetches, by which point the click's activation has expired,
// so we prime this persistent element during the gesture and reuse it for the real audio.
const SILENT_WAV = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQgAAAAAAAAAAAA='
const VOICE_KEY = 'mia_voice'

// Turkish menu names for the activation-link path (Turkish UI shows menu names, never "/path").
// Mirrors catalog.ts nav.* TR; English keeps the raw path. Only used for the visible link label.
const NAV_LABEL_TR: Record<string, string> = {
  '/targets': 'Hedefler',
  '/campaigns': 'Kampanyalar',
  '/templates': 'Şablonlar',
  '/training': 'Eğitim',
  '/analytics': 'Analitik',
  '/compliance': 'Uyumluluk',
  '/settings': 'Ayarlar',
  '/dashboard': 'Panel',
  '/ai': 'Yapay Zekâ Otopilot',
  '/ai/autopilot': 'Yapay Zekâ Otopilot',
  '/ai/campaign-builder': 'Kampanya Oluşturucu',
  '/ai/risk': 'İnsan Riski',
  '/ai/orchestrator': 'Uyarlanabilir Orkestratör',
  '/ai/micro-training': 'Mikro Eğitim',
  '/ai/report-to-sim': 'Rapordan Simülasyon',
  '/ai/vishing': 'Sesli Oltalama',
}

async function miaFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(path, { ...init, credentials: 'include' })
  const d = await r.json()
  if (!r.ok) throw new Error(d.error || 'Request failed')
  return d as T
}

// orgName is intentionally NOT shown anywhere user-facing: appending it to the greeting leaked an
// internal org/test label like "(PhishSim Internal)" into Mia's first line. The prop stays on the
// interface (callers still pass it) but Mia's greeting is the clean catalog string in both locales.
export default function MiaWidget({ orgId, hidden }: MiaWidgetProps) {
  const t = useT()
  const { locale } = useLocale()
  const [location] = useLocation()
  // Suggestion chips: index 3 is the feedback chip (used to flag explicitFeedback, language-agnostic).
  const SUGGESTIONS = [t('mia.sugLaunch'), t('mia.sugImport'), t('mia.sugReports'), t('mia.sugFeedback')]
  const [open, setOpen] = useState(false)
  const [ring, setRing] = useState<RingState>('idle')
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'mia',
      text: t('mia.greeting'),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [pta, setPta] = useState(false)
  const [activation, setActivation] = useState<ActivationState | null>(null)
  // Voice OUTPUT: ON by default, persisted in localStorage. When ON, Mia auto-speaks each reply.
  const [voiceOn, setVoiceOn] = useState<boolean>(() => {
    try { return localStorage.getItem(VOICE_KEY) !== 'off' } catch { return true }
  })
  // Index of the message currently being spoken (for the per-message stop control); -1 = auto-speak
  // of the latest reply (header stop control), null = nothing playing.
  const [playingIdx, setPlayingIdx] = useState<number | null>(null)

  const bottomRef = useRef<HTMLDivElement>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const unlockedRef = useRef(false)
  // Greeting is auto-spoken once per open (reset when the panel closes so reopening greets again).
  const greetedRef = useRef(false)
  // True for the duration of a push-to-talk gesture, so the trailing click never toggles the panel.
  const ptaGestureRef = useRef(false)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recRef = useRef<any>(null)
  const transcriptR = useRef('')

  useEffect(() => {
    try { localStorage.setItem(VOICE_KEY, voiceOn ? 'on' : 'off') } catch { /* ignore */ }
  }, [voiceOn])

  const refreshActivation = useCallback(async () => {
    try {
      const d = await miaFetch<{ activation: ActivationState }>(
        `/api/mia/activation?orgId=${orgId}&locale=${locale}`,
      )
      setActivation(d.activation)
    } catch { /* optional */ }
  }, [orgId, locale])

  useEffect(() => {
    if (orgId && open) refreshActivation()
  }, [orgId, open, refreshActivation])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => () => {
    recRef.current?.abort?.()
    audioRef.current?.pause()
  }, [])

  // Unlock audio INSIDE a user gesture (click/tap/hold) so a later programmatic play() — which runs
  // after the chat + TTS round-trips, past the gesture window — is allowed by the browser.
  const unlockAudio = useCallback(() => {
    const a = audioRef.current
    if (!a || unlockedRef.current) return
    try {
      a.src = SILENT_WAV
      a.muted = true
      const p = a.play()
      const done = () => { try { a.pause(); a.currentTime = 0 } catch { /* noop */ } a.muted = false; unlockedRef.current = true }
      if (p && typeof (p as Promise<void>).then === 'function') (p as Promise<void>).then(done).catch(() => { a.muted = false })
      else done()
    } catch { a.muted = false }
  }, [])

  // The floating avatar OPENS the panel (and primes audio inside the gesture so the greeting/replies
  // can auto-play). It never CLOSES — closing is only the explicit ✕ in the header, so a mic release,
  // blur or focus loss can never dismiss Mia.
  const openPanel = useCallback(() => {
    if (voiceOn) unlockAudio()
    setOpen(true)
  }, [voiceOn, unlockAudio])

  const stopAudio = useCallback(() => {
    const a = audioRef.current
    try { a?.pause() } catch { /* noop */ }
    setRing('idle'); setPlayingIdx(null)
  }, [])

  // Fetch TTS for `text` and play it on the single persistent <audio> element. idx marks which
  // message is speaking (null = auto-speak of the latest reply). Fails silently to text-only.
  const playText = useCallback(async (text: string, idx: number | null) => {
    const a = audioRef.current
    if (!a || !text.trim()) return
    try {
      try { a.pause() } catch { /* noop */ } // never overlap two playbacks
      setRing('speaking'); setPlayingIdx(idx)
      const res = await fetch('/api/mia/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ text, locale }),
      })
      if (!res.ok) { setRing('idle'); setPlayingIdx(null); return }
      const blob = await res.blob()
      if (!blob || blob.size === 0) { setRing('idle'); setPlayingIdx(null); return }
      if (a.src && a.src.startsWith('blob:')) URL.revokeObjectURL(a.src)
      const url = URL.createObjectURL(blob)
      a.src = url; a.muted = false
      a.onended = () => { setRing('idle'); setPlayingIdx(null); URL.revokeObjectURL(url) }
      a.onerror = () => { setRing('idle'); setPlayingIdx(null) }
      await a.play()
    } catch {
      // autoplay blocked, network error, or no audio → stay text-only, never break the chat.
      setRing('idle'); setPlayingIdx(null)
    }
  }, [locale])

  // Auto-speak the greeting when the panel opens. Opening is a user gesture (handled in openPanel,
  // which primes the audio element), so programmatic playback is allowed. Fires once per open and is
  // not re-triggered by toggling voice; if playback is blocked it falls back silently to text.
  useEffect(() => {
    if (!open) { greetedRef.current = false; return }
    if (greetedRef.current) return
    greetedRef.current = true
    if (!voiceOn) return
    const greeting = messages[0]?.text
    if (greeting && greeting.trim()) void playText(greeting, 0)
  }, [open, voiceOn, messages, playText])

  const send = useCallback(async (text?: string, opts?: { explicitFeedback?: boolean }) => {
    const msg = (text ?? input).trim()
    if (!msg || loading) return
    // Prime audio inside this gesture so the reply can speak once it arrives (autoplay policy).
    if (voiceOn) unlockAudio()
    setInput('')
    setMessages(m => [...m, { role: 'user', text: msg }])
    setLoading(true)
    setRing('thinking')
    try {
      const d = await miaFetch<{ reply: string; activation?: ActivationState }>('/api/mia/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId,
          message: msg,
          pathname: location,
          locale,
          explicitFeedback: opts?.explicitFeedback ?? /feedback|suggest/i.test(msg),
          // PS-MIA-CALLWINDOW-01. The browser's own zone, sent with every message so a handoff
          // request can resolve "9am" to an absolute instant. This is NOT the contact form (name /
          // phone / best-time is a later build) — it is the one field that makes a stated call time
          // usable at all, and it costs the user nothing.
          timezone: (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone } catch { return undefined } })(),
        }),
      })
      const reply = d.reply || t('mia.fallback')
      setMessages(m => [...m, { role: 'mia', text: reply }])
      if (d.activation) setActivation(d.activation)
      setLoading(false)
      if (voiceOn) void playText(reply, null) // auto-speak; fire-and-forget, fails to text-only
    } catch (e) {
      const raw = e instanceof Error ? e.message : ''
      const text = /sign in/i.test(raw)
        ? t('mia.errSignIn')
        : /workspace/i.test(raw)
          ? t('mia.errWorkspace')
          : /temporarily unavailable|FORBIDDEN/i.test(raw)
            ? t('mia.errMoment')
            : t('mia.errGeneric')
      setMessages(m => [...m, { role: 'mia', text }])
      setLoading(false)
      setRing('idle')
    }
  }, [input, loading, orgId, location, playText, unlockAudio, voiceOn, t, locale])

  const startPta = useCallback(() => {
    if (typeof window === 'undefined') return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!SR) return
    // Mark the gesture so the click that follows mouseup/touchend does NOT toggle the panel closed.
    ptaGestureRef.current = true
    if (voiceOn) unlockAudio() // prime playback inside this hold gesture so the reply can speak
    transcriptR.current = ''
    const rec = new SR()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = locale === 'tr' ? 'tr-TR' : 'en-US'
    rec.onresult = (e: { results: SpeechRecognitionResultList }) => {
      let t = ''
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript
      transcriptR.current = t
    }
    rec.onerror = () => { setPta(false); setRing('idle') }
    recRef.current = rec
    rec.start()
    setPta(true)
    setRing('listening')
  }, [locale, voiceOn, unlockAudio])

  const stopPta = useCallback(() => {
    recRef.current?.stop()
    recRef.current = null
    setPta(false)
    const t = transcriptR.current.trim()
    transcriptR.current = ''
    if (t) send(t)
    else setRing('idle')
  }, [send])

  if (hidden || !orgId) return null

  const btnClass =
    ring === 'idle' ? 'mia-idle'
    : ring === 'listening' ? 'mia-listen'
    : ring === 'speaking' ? 'mia-speak'
    : ''

  const rc = RING[ring]

  return (
    <>
      <style>{`
        @keyframes mia-bob   { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
        @keyframes mia-pulse { 0%,100%{box-shadow:0 0 0 0 ${RING.listening}88} 50%{box-shadow:0 0 0 10px ${RING.listening}00} }
        @keyframes mia-shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-3px)} 40%{transform:translateX(3px)} 60%{transform:translateX(-3px)} 80%{transform:translateX(3px)} }
        @keyframes mia-dot   { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
        .mia-idle   { animation: mia-bob   3s ease-in-out infinite }
        .mia-listen { animation: mia-pulse 0.8s ease-in-out infinite }
        .mia-speak  { animation: mia-shake 0.4s ease-in-out infinite }
      `}</style>

      {/* Single persistent audio element for Mia's voice — primed on a gesture, reused for every
          reply so playback survives the async chat/TTS round-trip. */}
      <audio ref={audioRef} hidden preload="auto" />

      <button
        className={btnClass}
        type="button"
        onClick={() => {
          // A click that trails a push-to-talk gesture must NOT toggle the panel (that was the
          // mic-release-closes-the-window bug). Otherwise a plain click just opens Mia.
          if (ptaGestureRef.current) { ptaGestureRef.current = false; return }
          openPanel()
        }}
        onMouseDown={e => { e.preventDefault(); openPanel(); startPta() }}
        onMouseUp={() => { if (pta) stopPta() }}
        onTouchStart={e => { e.preventDefault(); openPanel(); startPta() }}
        onTouchEnd={() => { if (pta) stopPta() }}
        title={t('mia.holdToTalk')}
        style={{
          position: 'fixed', bottom: 24, right: 24,
          width: 60, height: 60, borderRadius: '50%',
          border: `3px solid ${rc}`, background: '#04222A',
          cursor: 'pointer', zIndex: 1000, padding: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 4px 24px ${rc}55`, outline: 'none', userSelect: 'none',
        }}
      >
        <img src="/brand/mia-avatar.png" alt="Mia" style={{
          width: 54, height: 54, borderRadius: '50%',
          objectFit: 'cover', objectPosition: 'top center', pointerEvents: 'none',
        }} />
      </button>

      {open && (
        <div style={{
          position: 'fixed', bottom: 96, right: 24,
          width: 380, maxWidth: 'calc(100vw - 32px)', height: 540, maxHeight: 'calc(100vh - 120px)',
          background: '#04222A', borderRadius: 18,
          border: '1px solid rgba(139,92,246,0.25)',
          display: 'flex', flexDirection: 'column', zIndex: 999,
          boxShadow: '0 24px 64px rgba(0,0,0,0.6)', overflow: 'hidden',
        }}>
          <div style={{ padding: '12px 16px', background: '#021519', borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#E6F4F1', flex: 1 }}>{t('mia.title')}</div>
              {ring === 'speaking' && (
                <button
                  type="button"
                  onClick={stopAudio}
                  title={t('mia.stop')}
                  style={{ border: 'none', background: 'transparent', color: '#22c55e', cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}
                >
                  <span style={{ animation: 'mia-dot 1s ease-in-out infinite' }}>●</span>{t('mia.speaking')} ⏹
                </button>
              )}
              {/* Voice ON/OFF — persisted; clicking is a gesture so it also unlocks playback. */}
              <button
                type="button"
                aria-pressed={voiceOn}
                title={voiceOn ? t('mia.muteOn') : t('mia.muteOff')}
                onClick={() => {
                  setVoiceOn(v => {
                    const next = !v
                    if (next) unlockAudio(); else stopAudio()
                    return next
                  })
                }}
                style={{ border: 'none', background: 'transparent', color: voiceOn ? '#8FB8FF' : '#888', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}
              >{voiceOn ? '🔊' : '🔇'}</button>
              <button type="button" onClick={() => { stopAudio(); setOpen(false) }} style={{
                border: 'none', background: 'transparent', color: '#888', cursor: 'pointer',
              }}>✕</button>
            </div>
            {activation && !activation.activated && (
              <div style={{ marginTop: 10, padding: '8px 10px', borderRadius: 8, background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.3)' }}>
                <div style={{ fontSize: 10, color: '#8FB8FF', marginBottom: 4 }}>
                  {t('mia.setupLabel')} {activation.step}/{activation.totalSteps}: {activation.label}
                </div>
                <div style={{ fontSize: 11, color: '#8FB8FF', lineHeight: 1.4 }}>
                  {activation.nextAction}{' '}
                  <a href={activation.nextLink} style={{ color: '#8FB8FF' }}>{locale === 'tr' ? (NAV_LABEL_TR[activation.nextLink] ?? activation.nextLink) : activation.nextLink}</a>
                </div>
              </div>
            )}
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px' }}>
            {messages.map((m, i) => (
              <div key={i} style={{ marginBottom: 10, display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '82%', padding: '9px 12px', fontSize: 13, lineHeight: 1.5,
                  borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '4px 14px 14px 14px',
                  background: m.role === 'user' ? PRIMARY : 'rgba(255,255,255,0.06)', color: '#E6F4F1',
                }}>{m.text}</div>
                {m.role === 'mia' && m.text.trim() && (
                  <button
                    type="button"
                    onClick={() => (playingIdx === i ? stopAudio() : playText(m.text, i))}
                    title={playingIdx === i ? t('mia.stop') : t('mia.play')}
                    style={{ marginTop: 3, border: 'none', background: 'transparent', color: playingIdx === i ? '#22c55e' : '#5f7e8a', cursor: 'pointer', fontSize: 11, padding: '0 4px', lineHeight: 1.2 }}
                  >{playingIdx === i ? '⏹' : '▶'}</button>
                )}
              </div>
            ))}
            {loading && <div style={{ color: '#666', fontSize: 12 }}>{t('mia.thinking')}</div>}
            {messages.length === 1 && !loading && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {SUGGESTIONS.map((s, si) => (
                  <button key={s} type="button" onClick={() => send(s, { explicitFeedback: si === 3 })} style={{
                    padding: '6px 10px', borderRadius: 999, fontSize: 11, cursor: 'pointer',
                    border: '1px solid rgba(124,58,237,0.4)', background: 'rgba(124,58,237,0.1)', color: '#8FB8FF',
                  }}>{s}</button>
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div style={{ padding: '10px 12px', borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', gap: 8 }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
              placeholder={t('mia.placeholder')}
              style={{
                flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 10, padding: '9px 12px', color: '#E6F4F1', fontSize: 13, outline: 'none',
              }}
            />
            <button type="button" onClick={() => send()} disabled={loading || !input.trim()} style={{
              padding: '9px 14px', borderRadius: 10, background: PRIMARY, border: 'none', color: '#fff', cursor: 'pointer',
              opacity: input.trim() ? 1 : 0.4,
            }}>{t('mia.send')}</button>
          </div>
        </div>
      )}
    </>
  )
}
