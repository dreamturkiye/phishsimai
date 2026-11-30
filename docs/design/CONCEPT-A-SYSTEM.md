# Concept A — PhishSim AI Design System

**Status:** active · **Created:** 2026-11-30 (PS-RETAIL-01) · **Owner:** Claude
**Source of truth for tokens:** `client/src/index.css` (`:root` + `@theme inline`).
**Design origin:** `phishsim-tasarim-v2/a/index.html` ("Concept A", dark abyss-teal / mint-green).

Concept A is the design language for the **whole app**. As of PS-RETAIL-02 (2026-11-30) it is
applied app-wide: the shadcn design tokens in `client/src/index.css` are retargeted to the Concept A
palette, so every token-driven page (dashboard, auth/signup, settings, campaigns, templates,
analytics, SEO, blog) renders on abyss-teal + mint-green; a one-pass sweep converted the remaining
hardcoded brand/neutral classes to Concept A tokens. No page is left on the old near-black/violet
theme (intentional exceptions: per-brand swatch hexes in the template picker, and the generated
printable compliance certificate's own print CSS). The landing (both languages) uses the same
components with injected copy — no per-language or per-country fork.

## 1. Color

| Token | CSS var | Hex | Tailwind utility | Use |
|---|---|---|---|---|
| Abyss | `--ca-abyss` | `#04222A` | `bg-abyss` | page background |
| Trench | `--ca-trench` | `#021519` | `bg-trench` | deepest sections, inset panels |
| Reef | `--ca-reef` | `#0A3640` | `bg-reef` | cards, raised surfaces (usually `/30`–`/50`) |
| Glow | `--ca-glow` | `#7CF2D8` | `text-glow` `bg-glow` | primary accent (mint), highlight words, checks, active |
| Lure | `--ca-lure` | `#FF3D7F` | `bg-lure` `text-lure` | primary CTA + danger/"required" accents |
| Foam | `--ca-foam` | `#E6F4F1` | `text-foam` | primary text on dark |
| Kelp | `--ca-kelp` | `#93B5AF` | `text-kelp` | muted / secondary text |
| Amber | `--ca-amber` | `#FFB547` | `text-amber-glow` | tertiary accent (best-practice, warnings) |
| Sky | `--ca-sky` | `#8FB8FF` | `text-sky-glow` | tertiary accent (partner/info) |
| Line | — | `rgba(230,244,241,.13)` | `border-line` | hairline borders |
| Line2 | — | `rgba(230,244,241,.22)` | `border-line2` | stronger borders, ghost button outline |

Opacity modifiers are standard Tailwind (`bg-glow/10`, `border-lure/30`). CTA text on `bg-lure`
is near-black `#1A0710` for contrast (from the source).

## 2. Type

- **Display:** `Big Shoulders` (800), tight leading, `letter-spacing:-.01em` → helper class
  `.ca-display` (and Tailwind `font-display`). Used for h1/h2/h3, stat numbers, prices.
- **Text:** `Geist` (300–700) → helper class `.ca-surface` (applied to the landing root) / Tailwind
  `font-geist`. Body copy 15–17px, line-height ~1.55.
- Both fonts are loaded via one Google Fonts `@import` at the top of `index.css`.

## 3. Spacing & radius

- Radius: cards/panels `rounded-2xl` (~16px) / `rounded-xl`; the source's base `--r` is 14px.
- Buttons are **fully rounded pills** (`rounded-full`), min height 44–52px.
- Section rhythm: `py-20`–`py-24`, hairline `border-t border-line` between sections.
- Container: existing `.container` utility (max-w 1280px, responsive padding) — unchanged.

## 4. Core components (as used on the landing, `client/src/pages/Home.tsx`)

- **Primary button (`BTN_LURE`):** `rounded-full bg-lure text-[#1A0710] hover:bg-lure/90` + pink
  glow shadow. For every "Start trial / primary action".
- **Ghost button (`BTN_GHOST`):** `rounded-full bg-transparent border border-line2 text-foam
  hover:border-glow hover:text-glow`. Secondary actions.
- **Card:** `rounded-2xl border border-line bg-reef/40`; hover `border-glow/40`.
- **Highlighted (pricing) card:** `border-glow/50 bg-glow/5` + glow shadow; badge is `bg-lure`.
- **Badge/pill:** `border-<accent>/30 bg-<accent>/10 text-<accent>` (glow for product, lure for
  "required"/danger, sky for partner).
- **Surface:** landing root is `ca-surface bg-abyss text-foam`.

## 5. How to consume it elsewhere

Use the utilities (`bg-abyss`, `text-glow`, `text-lure`, `bg-reef/40`, `border-line`, …) and the
`.ca-surface` / `.ca-display` helpers. Do not hardcode hex in components — the tokens are the
contract. When migrating a dashboard page, swap `bg-background`→`bg-abyss`, `text-foreground`→
`text-foam`, `text-muted-foreground`→`text-kelp`, violet accents→`glow`/`lure`, and buttons→the
pill looks above. The legacy shadcn tokens (`--primary`, `--background`, …) remain in place until
each app page is migrated, so un-migrated pages keep working.
