import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { useMemo } from "react";
import { toast } from "sonner";
import {
  Mail, MousePointer, KeyRound, Shield, Plus, ArrowRight,
  BookOpen, Users, BarChart3, TrendingDown, Zap, ChevronRight, Target
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useT, useLocale, fmtDate, fmtNumber } from "@/i18n";
import { useAiOverview } from "@/lib/aiApi";
import { Bot } from "lucide-react";
import DarkWebExposureCard from "@/components/DarkWebExposureCard";

const mockTrend = [
  { month: "Nov", clickRate: 32 },
  { month: "Dec", clickRate: 28 },
  { month: "Jan", clickRate: 24 },
  { month: "Feb", clickRate: 19 },
  { month: "Mar", clickRate: 15 },
  { month: "Apr", clickRate: 11 },
  { month: "May", clickRate: 8 },
];

const statusConfig: Record<string, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-kelp/15 text-kelp border-kelp/30" },
  scheduled: { label: "Scheduled", className: "bg-sky-glow/15 text-sky-glow border-sky-glow/30" },
  active: { label: "Active", className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  completed: { label: "Completed", className: "bg-glow/15 text-glow border-glow/30" },
  paused: { label: "Paused", className: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
};

export default function Dashboard() {
  const t = useT();
  const { locale } = useLocale();
  const { isAuthenticated, user } = useAuth();
  const [, navigate] = useLocation();

  const { orgId, orgName: activeOrgName } = useActiveOrg();
  const { data: orgsData } = trpc.orgs.myOrgs.useQuery(undefined, { enabled: isAuthenticated });
  const org = orgsData?.[0]?.org;

  const { data: analytics } = trpc.analytics.overview.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const { data: humanRisk } = trpc.analytics.humanRisk.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  // PS-AI-AUTOPILOT: first-run card (off) / status line (on). Degrades to nothing while loading.
  const { data: aiOv } = useAiOverview(orgId);
  const { data: campaigns } = trpc.campaigns.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const { data: targets } = trpc.targets.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });

  const seedMutation = trpc.seed.seedBuiltIns.useMutation({
    onSuccess: () => toast.success(t("dashboard.seedSuccess")),
    onError: (e) => toast.error(e.message),
  });

  const stats = analytics?.stats;
  const sent = stats?.sent ?? 0;
  const clicked = stats?.clicked ?? 0;
  const submitted = stats?.submitted ?? 0;

  const clickRate = sent > 0 ? ((clicked / sent) * 100).toFixed(1) : "0";
  const submitRate = sent > 0 ? ((submitted / sent) * 100).toFixed(1) : "0";

  const recentCampaigns = useMemo(() => (campaigns ?? []).slice(0, 5), [campaigns]);
  const activeCampaigns = (campaigns ?? []).filter(c => c.status === "active").length;

  const firstName = user?.name?.split(" ")[0] ?? "there";

  return (
    <AppLayout title={t("dashboard.title")}>
      <div className="space-y-6">
        {/* Welcome banner */}
        <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/8 via-primary/4 to-transparent p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold mb-1">{t("dashboard.welcomeBack", { name: firstName })}</h2>
              <p className="text-sm text-muted-foreground">
                {activeOrgName ?? org?.name} · {activeCampaigns > 0 ? t("dashboard.activeCampaigns", { n: activeCampaigns, s: activeCampaigns > 1 ? "s" : "" }) : t("dashboard.noActiveCampaigns")}
              </p>
            </div>
            <Button onClick={() => navigate("/campaigns")} className="hidden sm:flex">
              <Plus className="w-4 h-4 mr-2" />
              {t("dashboard.newCampaign")}
            </Button>
          </div>
        </div>

        {/* PS-AI-AUTOPILOT first-run card: from here to a running program in ~3 clicks. */}
        {aiOv && !aiOv.settings.enabled && (
          <Card className="border-glow/40 bg-gradient-to-r from-glow/10 via-glow/5 to-transparent">
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center gap-4">
              <span className="inline-flex w-12 h-12 shrink-0 rounded-xl bg-glow/15 items-center justify-center"><Bot className="w-6 h-6 text-glow" aria-hidden /></span>
              <div className="flex-1 min-w-0">
                <h3 className="font-display text-xl font-extrabold mb-1">{t("dashboard.apTitle")}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{t("dashboard.apBody")}</p>
              </div>
              <Button onClick={() => navigate("/ai/autopilot")} className="shrink-0">{t("dashboard.apCta")}<ArrowRight className="w-4 h-4 ml-1.5" aria-hidden /></Button>
            </CardContent>
          </Card>
        )}
        {aiOv && aiOv.settings.enabled && (
          <button type="button" onClick={() => navigate("/ai/autopilot")} className="w-full text-left rounded-2xl border border-glow/30 bg-glow/5 px-5 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm hover:border-glow/50 transition-colors">
            <span className="inline-flex items-center gap-1.5 font-semibold text-glow"><Bot className="w-4 h-4" aria-hidden />{t("dashboard.apOn", { posture: t(`ai.posture.${aiOv.settings.posture}`) })}</span>
            <span className="text-muted-foreground">{t("dashboard.apActions", { n: fmtNumber(aiOv.actions24h, locale) })}</span>
            <span className="text-muted-foreground">{t("dashboard.apSent", { n: fmtNumber(aiOv.counts.today, locale), cap: fmtNumber(aiOv.settings.dailyCap, locale) })}</span>
            {aiOv.vishing.awaitingApproval > 0 && <span className="text-amber-glow font-medium">{t("dashboard.apAwaiting", { n: fmtNumber(aiOv.vishing.awaitingApproval, locale) })}</span>}
            <ArrowRight className="w-4 h-4 ml-auto text-muted-foreground" aria-hidden />
          </button>
        )}

        {campaigns && campaigns.length === 0 && (
          <Card className="border-glow/30 bg-glow/5">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-1">{t("dashboard.trialLiveTitle")}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t("dashboard.trialLiveDesc")}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => navigate("/targets")}>{t("dashboard.addEmployees")}</Button>
                <Button variant="outline" onClick={() => navigate("/campaigns")}>{t("dashboard.launchFirst")}</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* PS-HUMAN-RISK-01 tile — the single QBR number. Null reads "Not enough data yet", never a
            fabricated score; the "N of 3 dimensions" context stays honest about how complete it is. */}
        <Card className="border-border/60 mb-4">
          <CardContent className="p-6 flex items-center justify-between gap-6">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">{t("dashboard.humanRiskScore")}</div>
              {humanRisk?.score == null ? (
                <>
                  <div className="text-2xl font-semibold text-muted-foreground">{t("dashboard.notEnoughData")}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t("dashboard.runToBaseline")}</div>
                </>
              ) : (
                <>
                  <div className="text-5xl font-black text-primary leading-none">{humanRisk.score}<span className="text-xl text-muted-foreground font-medium">/100</span></div>
                  <div className="text-xs text-muted-foreground mt-2">{t("dashboard.dimensionsMeasured", { m: humanRisk.measured, t: humanRisk.total, partial: humanRisk.measured < humanRisk.total ? t("dashboard.dimensionsPartial") : "" })}</div>
                </>
              )}
            </div>
            <div className="hidden sm:block max-w-xs text-xs text-muted-foreground leading-relaxed">
              {t("dashboard.hrBlurb")}
            </div>
          </CardContent>
        </Card>

        {/* PS-DARKWEB-01 — Dark Web Exposure panel (free to all tiers; feeds the Human Risk Score). */}
        <div className="mb-4">
          <DarkWebExposureCard orgId={orgId} />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: t("dashboard.emailsSent"), value: fmtNumber(sent, locale), icon: Mail, color: "text-sky-glow", bg: "bg-sky-glow/10" },
            { label: t("dashboard.avgClickRate"), value: `${clickRate}%`, icon: MousePointer, color: "text-amber-400", bg: "bg-amber-500/10" },
            { label: t("dashboard.credSubmissions"), value: `${submitRate}%`, icon: KeyRound, color: "text-red-400", bg: "bg-red-500/10" },
            { label: t("dashboard.securityScore"), value: analytics?.postureScore == null ? t("dashboard.notEnoughData") : `${analytics.postureScore}`, icon: Shield, color: "text-primary", bg: "bg-primary/10", suffix: analytics?.postureScore == null ? "" : "/100" },
          ].map((s) => (
            <Card key={s.label} className="border-border/60">
              <CardContent className="p-5">
                <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center mb-3`}>
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                </div>
                <div className="text-2xl font-bold mb-0.5">
                  {s.value}
                  {(s as any).suffix && <span className="text-sm font-normal text-muted-foreground">{(s as any).suffix}</span>}
                </div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Click rate trend */}
          <Card className="lg:col-span-2 border-border/60">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">{t("dashboard.clickRateTrend")}</CardTitle>
                <div className="flex items-center gap-1 text-xs font-medium text-emerald-400">
                  <TrendingDown className="w-3.5 h-3.5" />
                  {t("dashboard.trendDelta")}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={mockTrend} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="clickGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="oklch(0.62 0.22 265)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="oklch(0.62 0.22 265)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.02 260)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "oklch(0.55 0.02 260)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "oklch(0.55 0.02 260)" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: "oklch(0.13 0.015 260)", border: "1px solid oklch(0.22 0.02 260)", borderRadius: "8px", fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="clickRate" stroke="oklch(0.62 0.22 265)" strokeWidth={2} fill="url(#clickGrad)" name={t("dashboard.clickRatePct")} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Quick actions */}
          <Card className="border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">{t("dashboard.quickActions")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: t("dashboard.qaCreate"), desc: t("dashboard.qaCreateDesc"), icon: Target, path: "/campaigns", color: "text-primary bg-primary/10" },
                { label: t("dashboard.qaAddEmployees"), desc: t("dashboard.qaAddEmployeesDesc", { n: targets?.length ?? 0 }), icon: Users, path: "/targets", color: "text-sky-glow bg-sky-glow/10" },
                { label: t("dashboard.qaBrowseTemplates"), desc: t("dashboard.qaBrowseTemplatesDesc"), icon: Mail, path: "/templates", color: "text-glow bg-glow/10" },
                { label: t("dashboard.qaAnalytics"), desc: t("dashboard.qaAnalyticsDesc"), icon: BarChart3, path: "/analytics", color: "text-amber-400 bg-amber-500/10" },
                { label: t("dashboard.qaTraining"), desc: t("dashboard.qaTrainingDesc"), icon: BookOpen, path: "/training", color: "text-emerald-400 bg-emerald-500/10" },
              ].map((a) => (
                <button
                  key={a.label}
                  onClick={() => navigate(a.path)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-accent/50 transition-colors text-left group"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${a.color.split(" ")[1]}`}>
                    <a.icon className={`w-4 h-4 ${a.color.split(" ")[0]}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{a.label}</div>
                    <div className="text-xs text-muted-foreground">{a.desc}</div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50 flex-shrink-0 group-hover:text-muted-foreground transition-colors" />
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Recent campaigns */}
        <Card className="border-border/60">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold">{t("dashboard.recentCampaigns")}</CardTitle>
            <Button variant="ghost" size="sm" className="text-xs h-7 text-muted-foreground" onClick={() => navigate("/campaigns")}>
              {t("dashboard.viewAll")} <ArrowRight className="w-3 h-3 ml-1" />
            </Button>
          </CardHeader>
          <CardContent>
            {recentCampaigns.length === 0 ? (
              <div className="text-center py-8">
                <Mail className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-3">{t("dashboard.noCampaignsYet")}</p>
                <Button size="sm" onClick={() => navigate("/campaigns")}>
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  {t("dashboard.createCampaign")}
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {recentCampaigns.map((c) => {
                  const sc = statusConfig[c.status] ?? statusConfig.draft;
                  return (
                    <div
                      key={c.id}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/30 cursor-pointer transition-colors"
                      onClick={() => navigate(`/campaigns/${c.id}`)}
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Mail className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">{c.name}</div>
                        <div className="text-xs text-muted-foreground">{fmtDate(c.createdAt, locale)}</div>
                      </div>
                      <Badge variant="outline" className={`text-xs border flex-shrink-0 ${sc.className}`}>
                        {t("status." + (statusConfig[c.status] ? c.status : "draft"))}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Seed button for first-time setup */}
        {sent === 0 && (campaigns ?? []).length === 0 && (
          <Card className="border-border/60 border-dashed">
            <CardContent className="p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-glow/10 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-glow" />
                </div>
                <div>
                  <div className="font-medium text-sm">{t("dashboard.loadBuiltinTitle")}</div>
                  <div className="text-xs text-muted-foreground">{t("dashboard.loadBuiltinDesc")}</div>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={seedMutation.isPending}
                onClick={() => seedMutation.mutate()}
              >
                {seedMutation.isPending ? t("dashboard.loading") : t("dashboard.loadContent")}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
