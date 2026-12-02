// PS-LANDING-GFX-01 — the hero illustration. One code-only SVG scene telling the product story:
// a phishing LURE (hook + spoofed-login bait on a flowing line) → the target is CAUGHT in the
// brand net → turned into an AI SHIELD + an A-grade (learning). Built on the fish+network-mesh
// motif. Motion (sonar pulse, orbit, line-flow, node twinkle) is added only under
// prefers-reduced-motion:no-preference via `ps-*` classes; the still state is fully composed.
import { useId } from "react";

export function HeroArt({ className = "", label }: { className?: string; label?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 440 440"
      className={className}
      fill="none"
      role="img"
      aria-label={
        label ??
        "PhishSim AI catches a phishing lure in its network and turns the moment into an AI-driven lesson and an A security grade."
      }
    >
      <defs>
        <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#7CF2D8" stopOpacity="0.28" />
          <stop offset="0.6" stopColor="#7CF2D8" stopOpacity="0.06" />
          <stop offset="1" stopColor="#7CF2D8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-shield`} x1="110" y1="110" x2="330" y2="330" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0A3640" />
          <stop offset="1" stopColor="#04222A" />
        </linearGradient>
        <linearGradient id={`${id}-body`} x1="150" y1="170" x2="310" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0E4A54" />
          <stop offset="1" stopColor="#063039" />
        </linearGradient>
        <radialGradient id={`${id}-node`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#B9FBEC" />
          <stop offset="1" stopColor="#7CF2D8" stopOpacity="0.4" />
        </radialGradient>
      </defs>

      {/* ambient halo */}
      <circle cx="220" cy="220" r="210" fill={`url(#${id}-halo)`} />

      {/* sonar / scan rings */}
      <g stroke="#7CF2D8" fill="none">
        <circle cx="220" cy="220" r="150" strokeOpacity="0.16" strokeWidth="1" className="ps-pulse-ring" />
        <circle cx="220" cy="220" r="178" strokeOpacity="0.1" strokeWidth="1" className="ps-pulse-ring" style={{ animationDelay: "1.4s" }} />
        <circle cx="220" cy="220" r="205" strokeOpacity="0.06" strokeWidth="1" className="ps-pulse-ring" style={{ animationDelay: "2.8s" }} />
      </g>

      {/* orbiting node ring */}
      <g className="ps-orbit" style={{ transformOrigin: "220px 220px" }}>
        <circle cx="220" cy="220" r="168" stroke="#7CF2D8" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="2 10" />
        <circle cx="220" cy="52" r="4" fill="#7CF2D8" />
        <circle cx="388" cy="220" r="3.5" fill="#8FB8FF" />
        <circle cx="220" cy="388" r="3.5" fill="#7CF2D8" fillOpacity="0.6" />
        <circle cx="52" cy="220" r="4" fill="#FF3D7F" />
      </g>

      {/* ── the phishing LURE: flowing line + hook + spoofed-login bait ── */}
      <g>
        <path d="M372 24 C356 70 352 108 338 150" stroke="#FF3D7F" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="5 7" className="ps-line-flow" />
        {/* spoofed-login bait card */}
        <g transform="rotate(10 338 150)">
          <rect x="312" y="128" width="52" height="40" rx="6" fill="#0A3640" stroke="#FF3D7F" strokeOpacity="0.7" strokeWidth="1.5" className="ps-bob" />
          <circle cx="338" cy="142" r="5" fill="none" stroke="#FF3D7F" strokeWidth="1.5" />
          <path d="M330 160c0-5 4-8 8-8s8 3 8 8" fill="none" stroke="#FF3D7F" strokeWidth="1.5" />
        </g>
        {/* hook */}
        <path d="M338 168 v18 a12 12 0 1 1 -12 -12" stroke="#FFB547" strokeWidth="2.4" strokeLinecap="round" fill="none" className="ps-bob" />
      </g>

      {/* ── shield + brand net (the CATCH) ── */}
      <path
        d="M220 92 L322 128 V214 c0 62 -44 108 -102 128 c-58 -20 -102 -66 -102 -128 V128 Z"
        fill={`url(#${id}-shield)`}
        stroke="#7CF2D8"
        strokeOpacity="0.55"
        strokeWidth="2"
      />
      {/* inner net lattice across the shield */}
      <g stroke="#7CF2D8" strokeOpacity="0.16" strokeWidth="1">
        <path d="M150 150 L220 132 L290 150 M150 150 L185 210 M290 150 L255 210 M185 210 L255 210 M185 210 L220 270 L255 210 M220 132 L220 200" />
      </g>

      {/* fish-mesh emblem (the caught target, now part of the defense) */}
      <g transform="translate(132 168) scale(1.46)">
        <path d="M34 45 C44 18 92 12 110 45 C92 78 44 72 34 45 Z" fill={`url(#${id}-body)`} stroke="#7CF2D8" strokeOpacity="0.6" strokeWidth="1.3" />
        <path d="M34 45 L10 24 L26 45 L10 66 Z" fill="#0A3640" stroke="#7CF2D8" strokeOpacity="0.4" strokeWidth="1.1" />
        <path d="M58 20 L74 7 L85 23 Z M58 70 L73 83 L85 69 Z" fill="#0A3640" stroke="#7CF2D8" strokeOpacity="0.4" strokeWidth="1.1" />
        <g stroke="#7CF2D8" strokeOpacity="0.85" strokeWidth="1.3" className="ps-mesh-flow">
          <path d="M42 45 L55 31 L62 45 L55 59 Z M62 45 L69 38 L83 45 L69 52 Z" fill="none" />
        </g>
        <g className="ps-nodes">
          {[[42, 45], [55, 31], [55, 59], [62, 45], [69, 38], [69, 52]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={i === 3 ? 3.2 : 2.5} fill={`url(#${id}-node)`} />
          ))}
          <circle cx="83" cy="45" r="2.8" fill="#FF3D7F" />
        </g>
        <circle cx="98" cy="40" r="4.2" fill="#04222A" stroke="#7CF2D8" strokeOpacity="0.8" strokeWidth="1.2" />
        <circle cx="98" cy="40" r="1.6" fill="#7CF2D8" />
      </g>

      {/* ── the OUTCOME: A-grade badge (learning / protected) ── */}
      <g transform="translate(300 300)">
        <circle cx="0" cy="0" r="34" fill="#04222A" stroke="#7CF2D8" strokeOpacity="0.8" strokeWidth="2" className="ps-glow-pulse" />
        <circle cx="0" cy="0" r="34" fill="none" stroke="#7CF2D8" strokeOpacity="0.9" strokeWidth="3" strokeDasharray="160 60" strokeLinecap="round" transform="rotate(-90)" />
        <text x="0" y="9" textAnchor="middle" fontFamily="'Big Shoulders','Arial Narrow',sans-serif" fontWeight="800" fontSize="34" fill="#7CF2D8">A</text>
      </g>

      {/* small shield-check (consent / safe) top-left of emblem */}
      <g transform="translate(118 300)">
        <circle cx="0" cy="0" r="22" fill="#04222A" stroke="#8FB8FF" strokeOpacity="0.6" strokeWidth="1.6" />
        <path d="M-8 0 L-2 6 L9 -7" stroke="#8FB8FF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </svg>
  );
}

export default HeroArt;
