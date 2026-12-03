# PhishSim AI — marketing intro video pipeline

Reproducible settings for the ~4.5-minute cinematic intro/capabilities videos
(Turkish + English). Keep these so future videos stay consistent.

## Output format
- **1920×1080, 30 fps, H.264 (yuv420p, crf 18) + AAC stereo**, ~4.5 min (~268–274 s).
- Turkish → `phishsimai-intro-tr.mp4`; English → `phishsimai-intro-en.mp4`.

## Toolchain
- Bespoke **per-frame SVG → PNG (librsvg `rsvg-convert`) → ffmpeg** pipeline (`render.mjs`). No Remotion/AE.
- Each scene renders N frames; frames encode to a silent clip; clips concat to a silent master;
  a single continuous audio track (VO + music) is muxed on at the end.
- Scripts are plain data modules: `script.tr.mjs` (Turkish) and `script.en.mjs` (English).
- Run: `PSLANG=tr node render.mjs --from A --to B` (render clip range; restart-safe) then
  `PSLANG=tr node render.mjs --finalize`. `PSLANG=en` for English. Fonts via a hermetic
  `fontconfig` pointing at the vendored Big Shoulders Display + Geist TTFs.

## Voiceover (the important part)
- **ElevenLabs `eleven_v3`** (most natural model), generated **one continuous call per scene**
  (the whole scene's narration in a single request) — NOT stitched per sentence. This is what
  makes sentence endings settle and removes the breath-intake bleed.
- **Per-scene post-processing** (ffmpeg): trim leading inhale/quiet (`silenceremove` < −42 dB),
  trim trailing artifact, `atempo≈0.97` (calm pace), ~40 ms fade-in + ~180 ms fade-out so every
  scene ends on a fully-decayed final word. Verify on the **waveform** — no breath transient at ends.
- Voices:
  - **Turkish:** `D6QpOJ61ltQ3whot6iJZ` (native İstanbul female).
  - **English:** `21m00Tcm4TlvDq8ikWAM` (Rachel — American female narrator).
- The container is firewalled from `api.elevenlabs.io`; VO is rendered **on the connected Mac**
  (key read from `~/phishsimai/.env.local`, never printed), then staged back and assembled in-container.

## Audio mix
- One continuous timeline: each scene's VO placed by `adelay` at its start (+~0.35 s lead) — no
  per-clip concat seams (so **no swoosh**).
- **Music:** original synthesized ambient pad (ffmpeg sine layers + tremolo + echo + low-pass — CC0,
  no copyrighted material), sidechain-**ducked ~20 dB under the VO**, 1.5 s fade-in / 2.5 s fade-out.
- Target loudness ≈ −19 dB mean / −3 dB peak (alimiter ceiling).

## Visual rules (image-forward / cinematic)
- **Every scene** has a full-bleed darkened + blurred cinematic phishing-themed **backdrop**
  (from `client/public/brand/img/*.jpg` + the uploaded AI renders) with slow parallax Ken-Burns and
  a direction-aware gradient **scrim** for text legibility. Never a flat solid-color fill.
- ONE focal element per shot; generous negative space; real app screenshots in **floating browser
  frames** with soft depth shadows + a subtle mirrored reflection and focus-targeted Ken-Burns that
  zooms to the exact card being discussed.
- Cinematic grade: vignette + fine film grain. Eased content dissolves between scenes.
- A few data/UX beats use clean animated panels (dark-web console, SMS/Outlook report, Mia chat,
  animated risk gauge, count-up). Lookalike brands only; no fabricated product UI.

## Typography & safe margins
- Display: **Big Shoulders Display** (Black/ExtraBold); body: **Geist**.
- **Measured auto-fit**: text width is measured with the real font (ImageMagick) and shrunk to fit a
  **8% safe margin** (max width 1612 px) — never overflows.
- Each line is clip-banded with **top headroom ≈ 0.34·fontSize** and line-height **1.3** so ascenders
  and Turkish diacritics (Ş, İ, ğ, ö, ü) are never clipped. Baseline at 0.80·fontSize within the box.

## Brand
- Palette (Concept A): abyss `#04222A`, mint `#7CF2D8`, lure `#FF3D7F`, foam `#F4FCF9`, gold `#C9A24A`.
- **Logo:** high-res transparent fish-mark `client/public/brand/phishsimai-logo.png` (1629×486),
  shown crisp and centered in negative space on the opening headliner and the end card.

## Honest capability copy (both languages)
500+ templates · AI Autopilot (autonomous orchestrator) · real-time human risk score (A–F) ·
dark-web exposure (free on every plan) · SMS/smishing · Outlook/Zimbra "Report Phishing" ·
Microsoft 365 / Entra + Google Workspace directory sync · surveys & policy acknowledgment ·
certificates & A–F grading · multi-format export & SIEM · 2FA & API · Mia (in-product AI assistant) ·
gamification/leaderboard · 10-minute setup, 30-day free trial, no card.
