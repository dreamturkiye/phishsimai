// Concept A design tokens for the video pipeline — mirrored from client/src/index.css
// (abyss-teal / mint-green cinematic, Big Shoulders + Geist). Kept in sync by hand;
// the single source of truth for the app remains index.css / CONCEPT-A-SYSTEM.md.

export const CA = {
  abyss: "#04222A",
  trench: "#021519",
  reef: "#0A3640",
  reefDeep: "#0E4A54",
  glow: "#7CF2D8", // mint — primary accent
  glowDim: "#5BE0C0",
  lure: "#FF3D7F", // pink — danger / phishing cue
  foam: "#E6F4F1", // near-white text
  kelp: "#93B5AF", // muted text
  amber: "#FFB547",
  sky: "#8FB8FF",
  border: "rgba(230,244,241,0.14)",
} as const;

// Font families as registered via video/assets/fonts/fonts.conf.
export const FONT = {
  display: "Big Shoulders Display", // headings
  text: "Geist", // body
} as const;

// Canvas geometry — 1080p.
export const CANVAS = { w: 1920, h: 1080 } as const;

// Safe content margins.
export const MARGIN = { x: 140, top: 150, bottom: 150 } as const;

// Approximate average glyph advance as a fraction of font-size, used for word-wrap.
// Big Shoulders Display is condensed (narrow); Geist is a normal-width humanist sans.
// Calibrated conservatively so lines never overflow the safe area.
export const ADVANCE = {
  [FONT.display]: 0.46,
  [FONT.text]: 0.55,
} as const;

// Render defaults.
export const RENDER = {
  fps: 24,
  // Per-scene motion.
  fadeSec: 0.4,
  // Ken Burns zoom amount across a scene (1.0 = none).
  zoom: 1.05,
  // Extra hold after narration audio ends, so a scene does not cut on the last word.
  tailSec: 0.7,
  minSceneSec: 3.2,
} as const;
