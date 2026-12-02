// PS-LANDING-GFX-01 — cohesive custom icon set for the public landing (EN + TR share it).
// Branded geometric/line icons in the Concept A palette, built to a single spec so the
// capability grids, "how it works" steps and feature cards all read as ONE system:
//   • viewBox 24×24, fill none, stroke currentColor, stroke-width 1.7, round caps/joins
//   • a recurring "node" dot (the logo's network-mesh motif) seeded into most glyphs
// Decorative by default (aria-hidden); the colour comes from the parent via currentColor.
// NO emoji, NO lucide, NO stock — every path is drawn here.
import type { ReactNode } from "react";

// Each entry is the INNER markup of a 24×24 icon. Keep stroke-width + corner feel consistent.
const PATHS: Record<string, ReactNode> = {
  // ── AI Autopilot six ──────────────────────────────────────────────────────
  // Human Risk Scoring — gauge arc + needle, node at the pivot.
  risk: (
    <>
      <path d="M4 16a8 8 0 0 1 16 0" />
      <path d="M12 16l4-4.5" />
      <circle cx="12" cy="16" r="1.4" fill="currentColor" stroke="none" />
      <path d="M6.2 13.2l.01 0M17.8 13.2l.01 0" />
    </>
  ),
  // Natural-language campaign builder — compose lines + spark.
  builder: (
    <>
      <path d="M4 7h10M4 12h7M4 17h9" />
      <path d="M17.5 4.5l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" />
    </>
  ),
  // Adaptive orchestrator — branching network that routes itself.
  orchestrator: (
    <>
      <circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="6" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="18" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" />
      <path d="M6.7 12h3.6M13.3 11.1l3.7-3.7M13.3 12.9l3.7 3.7" />
    </>
  ),
  // Instant micro-training — lightbulb lesson.
  training: (
    <>
      <path d="M9 17h6" />
      <path d="M10 20h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.5.4.6.8.6 1.2v.5h6v-.5c0-.4.1-.8.6-1.2A6 6 0 0 0 12 3Z" />
    </>
  ),
  // Report-to-simulation — inbox with a recycle/return arc.
  report: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2.2" />
      <path d="M3.8 7l8.2 5.5L20.2 7" />
      <path d="M15 15.5a2.6 2.6 0 1 1-.8-1.9" />
      <path d="M14.4 12.8l.4 1.9 1.9-.4" />
    </>
  ),
  // One-click vishing — handset + sound waves.
  vishing: (
    <>
      <path d="M5 4.5h3l1.4 3.5-1.9 1.4a11 11 0 0 0 4.6 4.6l1.4-1.9 3.5 1.4v3a1.5 1.5 0 0 1-1.6 1.5A14 14 0 0 1 3.5 6.1 1.5 1.5 0 0 1 5 4.5Z" />
      <path d="M16 4.5a4 4 0 0 1 3.5 3.5M15.5 8a1.6 1.6 0 0 1 .9 1" />
    </>
  ),

  // ── Platform ───────────────────────────────────────────────────────────────
  // Dark Web Exposure — shield with an eye over mesh dots.
  darkweb: (
    <>
      <path d="M12 3.2l6.5 2.3v5c0 4-2.8 7.2-6.5 8.3-3.7-1.1-6.5-4.3-6.5-8.3v-5z" />
      <path d="M8 11.5c1.1-1.6 2.5-2.4 4-2.4s2.9.8 4 2.4c-1.1 1.6-2.5 2.4-4 2.4s-2.9-.8-4-2.4Z" />
      <circle cx="12" cy="11.5" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  // 500 TR scenarios — layered template library.
  scenarios: (
    <>
      <rect x="4" y="4.5" width="12" height="12" rx="2" />
      <path d="M8 8.5h6M8 11h4" />
      <path d="M8.5 18.5A2 2 0 0 0 10.5 20H18a2 2 0 0 0 2-2V9.5" />
    </>
  ),
  // SMS / smishing — chat bubble with dots.
  sms: (
    <>
      <path d="M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H10l-4 3v-3H4.5A1.5 1.5 0 0 1 3 15V7a1.5 1.5 0 0 1 1.5-1.5Z" />
      <circle cx="8.5" cy="11" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="12" cy="11" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="11" r="1.05" fill="currentColor" stroke="none" />
    </>
  ),
  // Outlook report add-in — envelope with a check badge.
  outlook: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.2" />
      <path d="M3.8 6.5l8.2 5.5 8.2-5.5" />
      <path d="M14.5 16.5l1.8 1.8 3.2-3.4" />
    </>
  ),
  // Directory auto-sync — people node with circular sync arrows.
  dirsync: (
    <>
      <circle cx="12" cy="9" r="2.6" />
      <path d="M7 19a5 5 0 0 1 10 0" />
      <path d="M19.5 5.5a6 6 0 0 0-3-2M19.8 3v2.6h-2.6" />
    </>
  ),
  // Surveys & policy ack — clipboard with a check.
  surveys: (
    <>
      <rect x="5" y="4.5" width="14" height="16" rx="2.2" />
      <path d="M9 4.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 4.5v1h-6z" />
      <path d="M8.5 12.5l1.8 1.8 3.4-3.6" />
      <path d="M8.5 17h5" />
    </>
  ),
  // Certificates & A–F grading — rosette medal + ribbon.
  certificates: (
    <>
      <circle cx="12" cy="9.5" r="5" />
      <path d="M9.2 13.5L8 21l4-2 4 2-1.2-7.5" />
      <path d="M10 9.5l1.4 1.4 2.6-2.8" />
    </>
  ),
  // Multi-format export & SIEM — document with stream-out arrow.
  export: (
    <>
      <path d="M13 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8.5z" />
      <path d="M13 3.5V10h6" />
      <path d="M8.5 15.5h6M12 12.5v6M12 12.5l-1.8 1.8M12 12.5l1.8 1.8" transform="rotate(90 12 15.5)" />
    </>
  ),
  // 2FA & API — key with shield node.
  security: (
    <>
      <circle cx="8" cy="12" r="3.2" />
      <path d="M11.2 12H20M17 12v3M14.5 12v2.2" />
      <circle cx="8" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),

  // ── Steps + features (same system, reused for cohesion) ─────────────────────
  connect: (
    <>
      <circle cx="8" cy="9" r="2.4" />
      <circle cx="16" cy="9" r="2.4" />
      <path d="M3.5 19a4.5 4.5 0 0 1 9 0M11.5 19a4.5 4.5 0 0 1 9 0" />
    </>
  ),
  ai: (
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2.6" />
      <circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none" />
      <path d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3" />
    </>
  ),
  launch: (
    <>
      <path d="M5 13.5l6.5-6.5a7 7 0 0 1 6-2 7 7 0 0 1-2 6L9 17.5l-2-.5-1.5-1.5z" />
      <circle cx="14.5" cy="9.5" r="1.4" fill="currentColor" stroke="none" />
      <path d="M5 17.5c-1 1-1.2 2.6-1.2 2.6s1.6-.2 2.6-1.2" />
    </>
  ),
  analytics: (
    <>
      <path d="M4 20V4" />
      <path d="M4 20h16" />
      <path d="M8 16.5v-4M12 16.5V8M16 16.5v-6.5" />
      <circle cx="12" cy="8" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  consent: (
    <>
      <path d="M12 3.2l6.5 2.3v5c0 4-2.8 7.2-6.5 8.3-3.7-1.1-6.5-4.3-6.5-8.3v-5z" />
      <path d="M9 12l2 2 4-4.2" />
    </>
  ),
};

export type BrandIconName = keyof typeof PATHS | (string & {});

export function BrandIcon({
  name,
  className = "w-5 h-5",
  title,
}: {
  name: BrandIconName;
  className?: string;
  title?: string;
}) {
  const inner = PATHS[name] ?? PATHS.security;
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title && <title>{title}</title>}
      {inner}
    </svg>
  );
}

export default BrandIcon;
