// PS-LANDING-GFX-01 — stylized product mockup (pure SVG/CSS, NOT a screenshot). An illustrative
// dashboard scene so visitors "see" the product: a Human Risk Score gauge + A–F grade, a Dark Web
// Exposure panel, and a campaign/results tile. Invented/lookalike brands only (Northwind, Contoso,
// Globex…) — never a real customer or a real brand. EN + TR share the component; only the labels
// differ (passed via `lang`). The whole card is role="img" with one honest aria-label; the inner
// invented figures are aria-hidden so assistive tech never reads them as real data.
import { useId } from "react";

type Lang = "en" | "tr";

const L: Record<Lang, {
  alt: string;
  window: string;
  live: string;
  riskTitle: string;
  riskSub: string;
  grade: string;
  trend: string;
  darkTitle: string;
  exposed: string;
  sources: string[];
  campTitle: string;
  campName: string;
  metrics: { k: string; v: string }[];
  depts: string[];
}> = {
  en: {
    alt: "Illustrative preview of the PhishSim AI dashboard showing a human risk score, dark-web exposure and a campaign's results. Sample data and fictional brands.",
    window: "PhishSim AI — Dashboard",
    live: "Live",
    riskTitle: "Human Risk Score",
    riskSub: "Org-wide, recalculated daily",
    grade: "Grade B",
    trend: "down 14% this month",
    darkTitle: "Dark Web Exposure",
    exposed: "credentials exposed",
    sources: ["Northwind breach ’24", "Contoso Pay dump", "Globex combo-list"],
    campTitle: "Latest campaign",
    campName: "Payroll portal update",
    metrics: [
      { k: "Sent", v: "480" },
      { k: "Opened", v: "61%" },
      { k: "Clicked", v: "7%" },
      { k: "Reported", v: "38%" },
    ],
    depts: ["Finance", "Sales", "Ops", "IT"],
  },
  tr: {
    alt: "PhishSim AI panelinin örnek görünümü: insan risk skoru, karanlık ağ maruziyeti ve bir kampanyanın sonuçları. Örnek veriler ve kurgusal markalar.",
    window: "PhishSim AI — Panel",
    live: "Canlı",
    riskTitle: "İnsan Risk Skoru",
    riskSub: "Kurum geneli, her gün yeniden hesaplanır",
    grade: "Not B",
    trend: "bu ay %14 düştü",
    darkTitle: "Karanlık Ağ Maruziyeti",
    exposed: "kimlik bilgisi sızmış",
    sources: ["Northwind ihlali ’24", "Contoso Pay sızıntısı", "Globex kombo listesi"],
    campTitle: "Son kampanya",
    campName: "Bordro portalı güncellemesi",
    metrics: [
      { k: "Gönderildi", v: "480" },
      { k: "Açıldı", v: "%61" },
      { k: "Tıklandı", v: "%7" },
      { k: "Bildirildi", v: "%38" },
    ],
    depts: ["Finans", "Satış", "Operasyon", "BT"],
  },
};

function RiskGauge({ score = 72 }: { score?: number }) {
  const id = useId().replace(/:/g, "");
  const r = 42;
  const c = 2 * Math.PI * r;
  const frac = score / 100;
  return (
    <svg viewBox="0 0 110 110" className="h-28 w-28" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7CF2D8" />
          <stop offset="1" stopColor="#8FB8FF" />
        </linearGradient>
      </defs>
      <circle cx="55" cy="55" r={r} fill="none" stroke="#0E4A54" strokeWidth="9" />
      <circle
        cx="55"
        cy="55"
        r={r}
        fill="none"
        stroke={`url(#${id}-g)`}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${c * frac} ${c}`}
        transform="rotate(-90 55 55)"
        className="ps-ring-draw"
      />
      <text x="55" y="52" textAnchor="middle" fontFamily="'Big Shoulders','Arial Narrow',sans-serif" fontWeight="800" fontSize="30" fill="#E6F4F1">{score}</text>
      <text x="55" y="70" textAnchor="middle" fontSize="9" fill="#93B5AF">/ 100</text>
    </svg>
  );
}

export function ProductMockup({ lang = "en", className = "" }: { lang?: Lang; className?: string }) {
  const t = L[lang] ?? L.en;
  return (
    <div
      role="img"
      aria-label={t.alt}
      className={
        "relative w-full rounded-2xl border border-line2 bg-trench/80 shadow-2xl shadow-abyss/60 backdrop-blur-sm ps-tilt " +
        className
      }
    >
      {/* window chrome */}
      <div className="flex items-center gap-2 border-b border-line px-4 py-3" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-lure/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-glow/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-glow/70" />
        <span className="ml-2 text-xs font-medium text-kelp">{t.window}</span>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-glow/30 bg-glow/10 px-2 py-0.5 text-[10px] font-semibold text-glow">
          <span className="h-1.5 w-1.5 rounded-full bg-glow ps-blink" /> {t.live}
        </span>
      </div>

      <div className="grid gap-3 p-4 sm:grid-cols-5" aria-hidden="true">
        {/* risk score */}
        <div className="rounded-xl border border-line bg-reef/40 p-4 sm:col-span-3">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-kelp">{t.riskTitle}</div>
          <div className="mb-3 text-[11px] text-kelp/70">{t.riskSub}</div>
          <div className="flex items-center gap-4">
            <RiskGauge score={72} />
            <div className="space-y-2">
              <span className="inline-flex items-center rounded-md bg-glow/15 px-2 py-1 text-xs font-bold text-glow">{t.grade}</span>
              <div className="flex items-center gap-1.5 text-xs text-glow">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 15l-6-6-4 4-6-6" /><path d="M14 15h6v-6" /></svg>
                {t.trend}
              </div>
              {/* mini sparkline */}
              <svg viewBox="0 0 120 32" className="h-8 w-32" fill="none" aria-hidden="true">
                <polyline points="2,8 20,12 38,10 56,18 74,16 92,24 118,26" stroke="#7CF2D8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="118" cy="26" r="2.6" fill="#7CF2D8" />
              </svg>
            </div>
          </div>
        </div>

        {/* dark web exposure */}
        <div className="rounded-xl border border-lure/25 bg-lure/5 p-4 sm:col-span-2">
          <div className="mb-2 flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-lure" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3.2l6.5 2.3v5c0 4-2.8 7.2-6.5 8.3-3.7-1.1-6.5-4.3-6.5-8.3v-5z" /><circle cx="12" cy="11.5" r="1.1" fill="currentColor" stroke="none" /><path d="M8 11.5c1.1-1.6 2.5-2.4 4-2.4s2.9.8 4 2.4" /></svg>
            <span className="text-xs font-semibold text-foam">{t.darkTitle}</span>
          </div>
          <div className="mb-3 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold leading-none text-lure" style={{ fontFamily: "'Big Shoulders','Arial Narrow',sans-serif" }}>8</span>
            <span className="text-xs text-kelp">{t.exposed}</span>
          </div>
          <ul className="space-y-1.5">
            {t.sources.map((s) => (
              <li key={s} className="flex items-center gap-2 text-[11px] text-kelp">
                <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-lure/70" />
                <span className="truncate">{s}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* campaign results */}
        <div className="rounded-xl border border-line bg-reef/40 p-4 sm:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-wide text-kelp/70">{t.campTitle}</div>
              <div className="text-sm font-semibold text-foam">{t.campName}</div>
            </div>
            <div className="flex -space-x-2">
              {t.depts.map((d, i) => (
                <span key={d} className="flex h-6 items-center rounded-full border border-abyss bg-reef px-2 text-[10px] font-medium text-kelp" style={{ zIndex: 10 - i }}>{d}</span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {t.metrics.map((m, i) => {
              const widths = [92, 61, 7, 38];
              const colors = ["bg-sky-glow", "bg-glow", "bg-lure", "bg-amber-glow"];
              return (
                <div key={m.k}>
                  <div className="mb-1 flex items-baseline justify-between">
                    <span className="text-[10px] text-kelp">{m.k}</span>
                    <span className="text-xs font-bold text-foam">{m.v}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line">
                    <div className={"h-full rounded-full ps-bar " + colors[i]} style={{ width: `${widths[i]}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductMockup;
