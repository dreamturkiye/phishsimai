// PS-AI-UI — Adaptive Orchestrator: what it decided per high-risk employee (type / difficulty /
// channel + why), what it launched, what waits for approval, and "Run now". Only consented /
// enrolled employees are ever targeted — the rails card says so and the executor enforces it.
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMemo } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Activity, Play, ShieldCheck, Mail, MessageSquare, PhoneCall } from "lucide-react";
import { useT, useLocale, fmtDate, fmtNumber } from "@/i18n";
import { useAiOverview, useAiAudit, useAdaptiveQueue, useAdaptiveHistory, useRunOrchestrator, useSetAutopilot, type AdaptivePlan } from "@/lib/aiApi";
import { AiHeader, DidDoingNext, AuditFeed, StatTile, SectionTitle, AiEmpty, RiskMeter } from "@/components/ai/AiKit";
import { attackLabel } from "./AiRisk";

const CH_ICON = { email: Mail, sms: MessageSquare, vishing: PhoneCall } as const;

export default function AiOrchestrator() {
  const t = useT();
  const { locale } = useLocale();
  const { orgId } = useActiveOrg();
  const [, navigate] = useLocation();
  const { data: ov } = useAiOverview(orgId);
  const { data: queue, isLoading } = useAdaptiveQueue(orgId);
  const { data: history } = useAdaptiveHistory(orgId);
  const { data: audit, isLoading: auditLoading } = useAiAudit(orgId, "orchestrator", 30);
  const { data: targets = [] } = trpc.targets.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const run = useRunOrchestrator(orgId, locale);
  const setAp = useSetAutopilot(orgId);
  const tmap = useMemo(() => new Map(targets.map((x) => [x.id, `${x.firstName} ${x.lastName}`.trim()])), [targets]);
  const name = (id: number) => tmap.get(id) ?? `#${id}`;

  const on = !!ov?.settings.enabled;
  const nextRun = ov ? new Date(ov.nextDailyRunAt).toLocaleString(locale === "tr" ? "tr-TR" : "en-US", { dateStyle: "medium", timeStyle: "short" }) : "—";

  const onRun = async () => {
    try {
      const r = await run.mutateAsync();
      const e = r.summary?.execution ?? {};
      toast.success(t("ai.orch.ranToast", { plans: fmtNumber(r.summary?.plansCreated ?? 0, locale), launched: fmtNumber(e.launched ?? 0, locale), deferred: fmtNumber(e.deferred ?? 0, locale) }));
    } catch (e) { toast.error((e as Error).message); }
  };
  const toggle = async (v: boolean) => {
    try { await setAp.mutateAsync({ enabled: v, language: locale }); toast.success(v ? t("ai.autopilot.enabledToast") : t("ai.autopilot.pausedToast")); }
    catch (e) { toast.error((e as Error).message); }
  };

  const launched = (history ?? []).filter((h) => h.status === "launched");
  const awaiting = (history ?? []).filter((h) => h.status === "awaiting_approval");

  return (
    <AppLayout title={t("ai.orch.title")}>
      <div className="space-y-6">
        <AiHeader
          icon={Activity}
          title={t("ai.orch.title")}
          lead={t("ai.orch.lead")}
          settings={ov?.settings}
          action={<Button onClick={onRun} disabled={run.isPending || !orgId}><Play className="w-4 h-4 mr-2" aria-hidden />{run.isPending ? t("ai.orch.running") : t("ai.orch.runNow")}</Button>}
        />
        <DidDoingNext
          did={t("ai.orch.did", { n: fmtNumber(launched.length, locale) })}
          doing={on ? t("ai.orch.doingOn", { n: fmtNumber(queue?.length ?? 0, locale) }) : t("ai.orch.doingOff", { n: fmtNumber(queue?.length ?? 0, locale) })}
          next={on ? t("ai.orch.next", { when: nextRun }) : t("ai.orch.nextOff")}
        />

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-border/60">
              <CardContent className="p-5">
                <SectionTitle right={<Badge variant="outline">{fmtNumber(queue?.length ?? 0, locale)}</Badge>}>{t("ai.orch.upcoming")}</SectionTitle>
                {isLoading ? <div className="text-sm text-muted-foreground py-6 text-center">{t("ai.common.loading")}</div>
                  : !queue?.length ? <AiEmpty icon={Activity} title={t("ai.orch.emptyTitle")} body={on ? t("ai.orch.emptyBodyOn") : t("ai.orch.emptyBodyOff")} actionLabel={on ? t("ai.orch.runNow") : t("ai.orch.goAutopilot")} onAction={on ? onRun : () => navigate("/ai/autopilot")} />
                  : <PlanTable plans={queue} name={name} />}
              </CardContent>
            </Card>

            <Card className="border-border/60">
              <CardContent className="p-5">
                <SectionTitle>{t("ai.orch.history")}</SectionTitle>
                {!history?.length ? <div className="text-sm text-muted-foreground py-6 text-center">{t("ai.orch.historyEmpty")}</div> : <PlanTable plans={history} name={name} history />}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="border-glow/30 bg-glow/5">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm">{t("ai.orch.autoExec")}</div>
                  <Switch checked={on} onCheckedChange={toggle} disabled={setAp.isPending} aria-label={t("ai.orch.autoExec")} />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{on ? t("ai.orch.autoExecOn") : t("ai.orch.autoExecOff")}</p>
                <ul className="space-y-1.5 text-xs">
                  {[t("ai.rails.consent"), ov?.settings ? t("ai.rails.caps", { d: ov.settings.dailyCap, w: ov.settings.weeklyCap }) : "", ov?.settings ? t("ai.rails.cooldown", { n: ov.settings.cooldownDays }) : "", t("ai.rails.idempotent"), t("ai.orch.vishingGate")].filter(Boolean).map((x, i) => (
                    <li key={i} className="flex gap-2"><ShieldCheck className="w-3.5 h-3.5 mt-0.5 shrink-0 text-glow" aria-hidden /><span>{x}</span></li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <div className="grid grid-cols-2 gap-3">
              <StatTile label={t("ai.orch.statLaunched")} value={fmtNumber(launched.length, locale)} tone="text-glow" />
              <StatTile label={t("ai.orch.statAwaiting")} value={fmtNumber(awaiting.length, locale)} tone="text-amber-glow" />
            </div>
            <Card className="border-border/60">
              <CardContent className="p-5">
                <SectionTitle>{t("ai.orch.recent")}</SectionTitle>
                <AuditFeed items={audit} loading={auditLoading} limit={12} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function PlanTable({ plans, name, history }: { plans: AdaptivePlan[]; name: (id: number) => string; history?: boolean }) {
  const t = useT();
  const { locale } = useLocale();
  const [, navigate] = useLocation();
  return (
    <div className="overflow-x-auto -mx-2">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("ai.orch.colEmployee")}</TableHead>
            <TableHead>{t("ai.orch.colRisk")}</TableHead>
            <TableHead>{t("ai.orch.colPlan")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("ai.orch.colWhy")}</TableHead>
            <TableHead>{history ? t("ai.orch.colStatus") : t("ai.orch.colWhen")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {plans.map((p) => {
            const Icon = CH_ICON[p.recommendedChannel] ?? Mail;
            return (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{name(p.targetId)}</TableCell>
                <TableCell>{p.riskScoreAtPlan != null ? <RiskMeter score={p.riskScoreAtPlan} /> : "—"}</TableCell>
                <TableCell className="text-sm">
                  <span className="inline-flex items-center gap-1.5"><Icon className="w-3.5 h-3.5 text-primary" aria-hidden />{t(`ai.diff.${p.recommendedDifficulty}`)} {attackLabel(t, p.recommendedAttackType)}</span>
                  <div className="text-[11px] text-muted-foreground">{t(`ai.channel.${p.recommendedChannel}`)}{p.recommendedChannel === "sms" && !history ? ` · ${t("ai.orch.smsAsEmail")}` : ""}</div>
                </TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground max-w-xs">{p.reason}{p.skipReason && <div className="text-amber-glow mt-0.5">{p.skipReason}</div>}</TableCell>
                <TableCell className="text-xs">
                  {history ? (
                    <div className="space-y-1">
                      <Badge variant="outline" className={p.status === "launched" ? "border-glow/40 text-glow" : p.status === "awaiting_approval" ? "border-amber-glow/40 text-amber-glow" : "border-border/60 text-muted-foreground"}>{t(`ai.planStatus.${p.status}`)}</Badge>
                      {p.campaignId && <button type="button" className="block text-sky-glow hover:underline" onClick={() => navigate(`/campaigns/${p.campaignId}`)}>{t("ai.orch.openCampaign")}</button>}
                      {p.status === "awaiting_approval" && <button type="button" className="block text-sky-glow hover:underline" onClick={() => navigate("/ai/vishing")}>{t("ai.orch.reviewVishing")}</button>}
                      {p.launchedAt && <div className="text-muted-foreground">{fmtDate(p.launchedAt, locale)}</div>}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">{t("ai.orch.nextRun")}</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
