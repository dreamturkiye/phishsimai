// PS-LANDING-GFX-01 — shared, code-only brand art for the public landing (EN + TR identical).
// All SVG/CSS, no stock, no external image services. Every animated element degrades to a fully
// composed STATIC state; motion is added only under `@media (prefers-reduced-motion: no-preference)`
// via the `ps-*` classes defined in client/src/index.css. Decorative pieces are aria-hidden.
import { useId } from "react";

/* ─────────────────────────────────────────────────────────────────────────────
 * FishMesh — the brand motif: a low-poly triangular fish overlaid with a
 * network-node mesh (straight from the PhishSimAi logo). Reused as a recurring
 * accent across sections and as the heart of the hero illustration.
 * ──────────────────────────────────────────────────────────────────────────── */
export function FishMesh({
  className = "",
  animated = false,
  title,
}: {
  className?: string;
  animated?: boolean;
  title?: string;
}) {
  const id = useId().replace(/:/g, "");
  const node = `${id}-node`;
  return (
    <svg
      viewBox="0 0 120 90"
      className={className}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`${id}-body`} x1="20" y1="10" x2="110" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0A3640" stopOpacity="0.9" />
          <stop offset="1" stopColor="#04222A" stopOpacity="0.6" />
        </linearGradient>
        <radialGradient id={node} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#7CF2D8" />
          <stop offset="1" stopColor="#7CF2D8" stopOpacity="0.35" />
        </radialGradient>
      </defs>

      {/* body + fins */}
      <g stroke="#7CF2D8" strokeOpacity="0.55" strokeWidth="1.4" strokeLinejoin="round">
        <path d="M34 45 C44 18 92 12 110 45 C92 78 44 72 34 45 Z" fill={`url(#${id}-body)`} />
        <path d="M34 45 L10 24 L26 45 L10 66 Z" fill="#0A3640" fillOpacity="0.7" />
        <path d="M58 20 L74 7 L85 23 Z" fill="#0A3640" fillOpacity="0.55" />
        <path d="M58 70 L73 83 L85 69 Z" fill="#0A3640" fillOpacity="0.55" />
      </g>

      {/* low-poly facet lines */}
      <g stroke="#7CF2D8" strokeOpacity="0.28" strokeWidth="1">
        <path d="M42 45 L55 31 M42 45 L55 59 M55 31 L62 45 L55 59 M62 45 L69 38 M62 45 L69 52 M69 38 L83 45 L69 52 M69 38 L69 52" />
      </g>

      {/* network-mesh connectors (the brand net) */}
      <g stroke="#7CF2D8" strokeOpacity="0.9" strokeWidth="1.4" className={animated ? "ps-mesh-flow" : undefined}>
        <path d="M42 45 L55 31 L62 45 L55 59 Z M62 45 L69 38 L83 45 L69 52 Z" fill="none" />
      </g>

      {/* nodes */}
      <g className={animated ? "ps-nodes" : undefined}>
        {[
          [42, 45], [55, 31], [55, 59], [62, 45], [69, 38], [69, 52], [83, 45],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={i === 3 ? 3.4 : 2.6} fill={`url(#${node})`} />
        ))}
        {/* one lure-pink node for brand pop */}
        <circle cx="83" cy="45" r="2.8" fill="#FF3D7F" />
      </g>

      {/* eye */}
      <circle cx="98" cy="40" r="4.4" fill="#04222A" stroke="#7CF2D8" strokeOpacity="0.8" strokeWidth="1.3" />
      <circle cx="98" cy="40" r="1.7" fill="#7CF2D8" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * NodeConstellation — subtle animated node-network scattered over a panel.
 * Deterministic layout (SSR-safe, no Math.random at render) so prerender == hydrate.
 * ──────────────────────────────────────────────────────────────────────────── */
const CONSTELLATION = [
  [8, 18], [22, 9], [34, 24], [15, 40], [46, 14], [58, 33], [71, 11], [83, 27],
  [92, 46], [78, 52], [63, 58], [49, 48], [31, 55], [12, 66], [40, 72], [57, 78],
  [74, 70], [88, 66], [96, 82], [24, 85],
] as const;
const CLINKS = [
  [0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9],
  [9, 10], [10, 11], [11, 5], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16],
  [16, 17], [17, 18], [14, 19],
] as const;

export function NodeConstellation({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <g stroke="#7CF2D8" strokeOpacity="0.14" strokeWidth="0.25">
        {CLINKS.map(([a, b], i) => (
          <line key={i} x1={CONSTELLATION[a][0]} y1={CONSTELLATION[a][1]} x2={CONSTELLATION[b][0]} y2={CONSTELLATION[b][1]} />
        ))}
      </g>
      <g fill="#7CF2D8">
        {CONSTELLATION.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={i % 5 === 0 ? 0.7 : 0.45}
            fillOpacity={i % 3 === 0 ? 0.8 : 0.4}
            className="ps-twinkle"
            style={{ animationDelay: `${(i % 7) * 0.6}s` }}
          />
        ))}
        <circle cx={CONSTELLATION[4][0]} cy={CONSTELLATION[4][1]} r="0.8" fill="#FF3D7F" />
        <circle cx={CONSTELLATION[12][0]} cy={CONSTELLATION[12][1]} r="0.7" fill="#8FB8FF" />
      </g>
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * AuroraBackdrop — layered aurora/gradient-mesh with mint + lure glows, a node
 * constellation, and a soft grain overlay. The default (reduced-motion) state is
 * a complete, still composition; the `ps-aurora-*` classes add gentle drift.
 * ──────────────────────────────────────────────────────────────────────────── */
export function AuroraBackdrop({
  className = "",
  withConstellation = true,
  grain = true,
}: {
  className?: string;
  withConstellation?: boolean;
  grain?: boolean;
}) {
  return (
    <div className={"pointer-events-none absolute inset-0 overflow-hidden " + className} aria-hidden="true">
      <div className="absolute -top-32 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-glow/15 blur-[120px] ps-aurora-a" />
      <div className="absolute top-20 -left-24 h-[380px] w-[380px] rounded-full bg-sky-glow/10 blur-[110px] ps-aurora-b" />
      <div className="absolute -bottom-24 right-[-6rem] h-[420px] w-[420px] rounded-full bg-lure/10 blur-[120px] ps-aurora-c" />
      {withConstellation && <NodeConstellation className="absolute inset-0 h-full w-full opacity-60" />}
      {grain && <div className="absolute inset-0 ps-grain opacity-[0.5]" />}
    </div>
  );
}

/* GlowOrb — a single soft colour orb for section ambiance. PS-LANDING-COLOR-01: expanded hues so
 * dark stretches can be warmed with varied colour, not just mint. */
export type OrbColor = "glow" | "lure" | "sky" | "amber" | "violet" | "coral" | "cyan";
export function GlowOrb({
  color = "glow",
  className = "",
}: {
  color?: OrbColor;
  className?: string;
}) {
  const bg: Record<OrbColor, string> = {
    glow: "bg-glow/12",
    lure: "bg-lure/10",
    sky: "bg-sky-glow/10",
    amber: "bg-amber-glow/10",
    violet: "bg-violet/10",
    coral: "bg-coral/10",
    cyan: "bg-cyan-glow/10",
  };
  return <div className={`pointer-events-none absolute rounded-full blur-[110px] ${bg[color]} ${className}`} aria-hidden="true" />;
}

/* GridTexture — a faint technical grid wash for section backgrounds. */
export function GridTexture({ className = "" }: { className?: string }) {
  return <div className={"pointer-events-none absolute inset-0 ps-grid " + className} aria-hidden="true" />;
}

/* SectionDivider — an elegant mesh-accented divider between sections. */
export function SectionDivider({ className = "" }: { className?: string }) {
  return (
    <div className={"relative h-px w-full " + className} aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-glow/40 to-transparent" />
      <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-glow/50 bg-abyss" />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * PS-LANDING-COLOR-01 — colourful decorative graphics so no section is a flat teal
 * void. All code-only SVG/CSS; decorative (aria-hidden); motion gated via `ps-*`.
 * ──────────────────────────────────────────────────────────────────────────── */

/* RainbowRule — a slim multi-accent gradient hairline for section tops / bands. */
export function RainbowRule({ className = "" }: { className?: string }) {
  return (
    <div
      className={"h-[2px] w-full rounded-full bg-gradient-to-r from-glow via-sky-glow via-violet to-lure opacity-70 " + className}
      aria-hidden="true"
    />
  );
}

/* ColorMesh — a connected-node network tinted across the full accent set. The brand "net",
 * now in colour. Deterministic layout (SSR-safe). Decorative. */
const MESH_HUES = ["#7CF2D8", "#8FB8FF", "#FF3D7F", "#FFB547", "#A78BFA", "#FF7A59", "#4FD6E8"];
export function ColorMesh({ className = "", animated = true }: { className?: string; animated?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <g strokeWidth="0.25">
        {CLINKS.map(([a, b], i) => (
          <line
            key={i}
            x1={CONSTELLATION[a][0]} y1={CONSTELLATION[a][1]}
            x2={CONSTELLATION[b][0]} y2={CONSTELLATION[b][1]}
            stroke={MESH_HUES[i % MESH_HUES.length]}
            strokeOpacity="0.18"
          />
        ))}
      </g>
      <g>
        {CONSTELLATION.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx} cy={cy}
            r={i % 5 === 0 ? 0.85 : 0.5}
            fill={MESH_HUES[i % MESH_HUES.length]}
            fillOpacity={i % 3 === 0 ? 0.9 : 0.5}
            className={animated ? "ps-twinkle" : undefined}
            style={animated ? { animationDelay: `${(i % 7) * 0.6}s` } : undefined}
          />
        ))}
      </g>
    </svg>
  );
}

/* RadiantRings — concentric rings drawn with a multi-accent gradient stroke; a bright, premium
 * spot graphic for section corners. Rotation is gentle and gated. */
export function RadiantRings({ className = "", spin = true }: { className?: string; spin?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#7CF2D8" />
          <stop offset="0.35" stopColor="#8FB8FF" />
          <stop offset="0.7" stopColor="#A78BFA" />
          <stop offset="1" stopColor="#FF3D7F" />
        </linearGradient>
      </defs>
      <g className={spin ? "ps-spin-slow" : undefined} style={{ transformOrigin: "60px 60px" }}>
        <circle cx="60" cy="60" r="54" stroke={`url(#${id}-g)`} strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="6 10" />
        <circle cx="60" cy="60" r="40" stroke={`url(#${id}-g)`} strokeOpacity="0.7" strokeWidth="1.4" strokeDasharray="2 7" />
      </g>
      <g className={spin ? "ps-spin-rev" : undefined} style={{ transformOrigin: "60px 60px" }}>
        <circle cx="60" cy="60" r="26" stroke={`url(#${id}-g)`} strokeOpacity="0.9" strokeWidth="1.6" strokeDasharray="4 6" />
      </g>
      {[[60, 6], [114, 60], [60, 114], [6, 60]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.6" fill={MESH_HUES[i * 2]} />
      ))}
    </svg>
  );
}
