// PS-AI-UI — shared building blocks for the AI screens (Concept A, bilingual).
// Every screen leads with "what the AI did / is doing / will do next", has ONE primary action,
// and explains the next click in its empty state. Nothing here renders generated phishing HTML
// outside a sandboxed iframe (see HtmlPreview).
import { type ReactNode } from "react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useT, useLocale, fmtDate } from "@/i18n";
import { Sparkles, Pause, Play, ShieldCheck, Bot, UserRound, Cog, ArrowRight } from "lucide-react";
import { reasonFor, type AuditEntry, type AutopilotSettings } from "@/lib/aiApi";

/** Small pill: Autopilot ON / paused, links to the Autopilot screen. */
export function AutopilotChip({ settings, compact }: { settings?: AutopilotSettings | null; compact?: boolean }) {
  const t = useT();
  const [, navigate] = useLocation();
  const on = !!settings?.enabled;
  return (
    <button
      type="button"
      onClick={() => navigate("/ai/autopilot")}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors",
        on ? "border-glow/40 bg-glow/10 text-glow hover:bg-glow/15" : "border-border/60 bg-reef/30 text-muted-foreground hover:border-glow/40",
      )}
      aria-label={t("ai.autopilot.chipAria")}
    >
      {on ? <Play className="w-3 h-3" aria-hidden /> : <Pause className="w-3 h-3" aria-hidden />}
      {on ? t("ai.autopilot.on") : t("ai.autopilot.paused")}
      {!compact && on && settings && <span className="opacity-70 font-normal">· {t(`ai.posture.${settings.posture}`)}</span>}
    </button>
  );
}

/** Page header: title, one-line "what the AI is doing", Autopilot chip, ONE primary action. */
export function AiHeader({ title, lead, settings, action, icon: Icon = Sparkles }: {
  title: string; lead: ReactNode; settings?: AutopilotSettings | null; action?: ReactNode; icon?: React.ElementType;
}) {
  return (
    <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/8 via-primary/4 to-transparent p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex w-8 h-8 rounded-lg bg-primary/15 items-center justify-center"><Icon className="w-4 h-4 text-primary" aria-hidden /></span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h2>
            <AutopilotChip settings={settings} compact />
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">{lead}</p>
        </div>
        {action && <div className="shrink-0 flex gap-2">{action}</div>}
      </div>
    </div>
  );
}

/** Three-up strip: Did / Doing / Next. Pass short, plain sentences. */
export function DidDoingNext({ did, doing, next }: { did: ReactNode; doing: ReactNode; next: ReactNode }) {
  const t = useT();
  const cells = [
    { k: "did", label: t("ai.strip.did"), v: did, tone: "text-glow" },
    { k: "doing", label: t("ai.strip.doing"), v: doing, tone: "text-sky-glow" },
    { k: "next", label: t("ai.strip.next"), v: next, tone: "text-amber-glow" },
  ];
  return (
    <div className="grid sm:grid-cols-3 gap-3">
      {cells.map((c) => (
        <Card key={c.k} className="border-border/60 bg-reef/20">
          <CardContent className="p-4">
            <div className={cn("text-[11px] font-bold uppercase tracking-wider mb-1.5", c.tone)}>{c.label}</div>
            <div className="text-sm leading-relaxed">{c.v}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function StatTile({ label, value, hint, tone = "text-foreground" }: { label: string; value: ReactNode; hint?: ReactNode; tone?: string }) {
  return (
    <Card className="border-border/60">
      <CardContent className="p-4">
        <div className={cn("font-display text-3xl font-extrabold leading-none mb-1", tone)}>{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
        {hint && <div className="text-[11px] text-muted-foreground/80 mt-1">{hint}</div>}
      </CardContent>
    </Card>
  );
}

/** Empty state that says exactly what the next click is. */
export function AiEmpty({ title, body, actionLabel, onAction, icon: Icon = Sparkles }: {
  title: string; body: ReactNode; actionLabel?: string; onAction?: () => void; icon?: React.ElementType;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border/70 bg-reef/10 p-8 text-center">
      <span className="inline-flex w-12 h-12 rounded-xl bg-primary/10 items-center justify-center mb-3"><Icon className="w-6 h-6 text-primary" aria-hidden /></span>
      <h3 className="text-base font-bold mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-md mx-auto mb-4 leading-relaxed">{body}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction}>{actionLabel}<ArrowRight className="w-4 h-4 ml-1.5" aria-hidden /></Button>
      )}
    </div>
  );
}

const ACTOR_ICON = { autopilot: Bot, admin: UserRound, system: Cog } as const;

/** The explainable log: who did what and the plain-language why, in the active locale. */
export function AuditFeed({ items, loading, limit = 20, emptyText }: { items?: AuditEntry[]; loading?: boolean; limit?: number; emptyText?: string }) {
  const t = useT();
  const { locale } = useLocale();
  if (loading) return <div className="text-sm text-muted-foreground py-6 text-center">{t("ai.common.loading")}</div>;
  if (!items?.length) return <div className="text-sm text-muted-foreground py-6 text-center">{emptyText ?? t("ai.audit.empty")}</div>;
  return (
    <ol className="divide-y divide-border/50">
      {items.slice(0, limit).map((e) => {
        const Icon = ACTOR_ICON[e.actor] ?? Bot;
        return (
          <li key={e.id} className="py-3 flex gap-3">
            <span className={cn("mt-0.5 inline-flex w-7 h-7 shrink-0 rounded-md items-center justify-center", e.actor === "autopilot" ? "bg-glow/10 text-glow" : e.actor === "admin" ? "bg-sky-glow/10 text-sky-glow" : "bg-muted text-muted-foreground")}>
              <Icon className="w-3.5 h-3.5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground mb-0.5">
                <span className="font-semibold text-foreground/80">{t(`ai.actor.${e.actor}`)}</span>
                <span>·</span>
                <span>{t(`ai.cap.${e.capability}`)}</span>
                <span>·</span>
                <time dateTime={e.createdAt}>{fmtDate(e.createdAt, locale)} {new Date(e.createdAt).toLocaleTimeString(locale === "tr" ? "tr-TR" : "en-US", { hour: "2-digit", minute: "2-digit" })}</time>
              </div>
              <p className="text-sm leading-relaxed">{reasonFor(e, locale)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** 0–100 risk meter. Colour follows the score, never the brand accents alone. */
export function RiskMeter({ score, className }: { score: number; className?: string }) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  const tone = s >= 70 ? "bg-lure" : s >= 40 ? "bg-amber-glow" : "bg-glow";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="h-2 w-24 rounded-full bg-muted/60 overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s}>
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${s}%` }} />
      </div>
      <span className="text-sm font-semibold tabular-nums w-8">{s}</span>
    </div>
  );
}

/** Guardrail surface: the backend asserted lookalike-only; we show the invented brand, never a real one. */
export function LookalikeBadge({ brand, domain }: { brand?: string; domain?: string }) {
  const t = useT();
  return (
    <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-glow/30 bg-glow/5 px-3 py-1.5 text-xs">
      <ShieldCheck className="w-3.5 h-3.5 text-glow" aria-hidden />
      <span className="font-semibold text-glow">{t("ai.lookalike.passed")}</span>
      {brand && <Badge variant="outline" className="border-glow/30 text-foreground/90">{brand}</Badge>}
      {domain && <span className="text-muted-foreground font-mono">{domain}</span>}
    </div>
  );
}

/** Sandboxed preview of generated HTML — scripts, forms and navigation are blocked. */
export function HtmlPreview({ html, title, className }: { html: string; title: string; className?: string }) {
  return (
    <iframe
      title={title}
      sandbox=""
      referrerPolicy="no-referrer"
      srcDoc={html}
      className={cn("w-full rounded-lg border border-border/60 bg-white", className)}
    />
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{children}</h3>
      {right}
    </div>
  );
}
