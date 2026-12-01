// PS-AI-AUTOPILOT — the headline screen: ONE switch, a 2-step setup, the safety rails, and the
// explainable log of everything the AI did on its own. From trial start to a running,
// self-improving program in ~3 clicks: Turn on → confirm enrolled domain → pick posture → done.
import AppLayout from "@/components/AppLayout";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLocation } from "wouter";
import { useState } from "react";
import { toast } from "sonner";
import { Rocket, Pause, ShieldCheck, Bot, Gauge, Wand2, Activity, GraduationCap, Inbox, PhoneCall, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import { useT, useLocale, fmtNumber } from "@/i18n";
import { useAiOverview, useAiAudit, useSetAutopilot, type Posture } from "@/lib/aiApi";
import { AiHeader, DidDoingNext, AuditFeed, StatTile, SectionTitle } from "@/components/ai/AiKit";
import { cn } from "@/lib/utils";

const POSTURES: Posture[] = ["gentle", "standard", "aggressive"];
const POSTURE_CAPS: Record<Posture, { d: number; w: number; c: number }> = {
  gentle: { d: 5, w: 15, c: 21 }, standard: { d: 20, w: 60, c: 14 }, aggressive: { d: 50, w: 200, c: 7 },
};

export default function AiAutopilot() {
  const t = useT();
  const { locale } = useLocale();
  const { orgId } = useActiveOrg();
  const [, navigate] = useLocation();
  const { data: ov, isLoading } = useAiOverview(orgId);
  const { data: audit, isLoading: auditLoading } = useAiAudit(orgId, undefined, 60);
  const setAp = useSetAutopilot(orgId);
  const [setupOpen, setSetupOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [posture, setPosture] = useState<Posture>("standard");

  const s = ov?.settings;
  const on = !!s?.enabled;

  const enable = async () => {
    try {
      await setAp.mutateAsync({ enabled: true, posture, language: locale });
      toast.success(t("ai.autopilot.enabledToast"));
      setSetupOpen(false); setStep(1);
    } catch (e) { toast.error((e as Error).message); }
  };
  const pause = async () => {
    try { await setAp.mutateAsync({ enabled: false }); toast.success(t("ai.autopilot.pausedToast")); }
    catch (e) { toast.error((e as Error).message); }
  };
  const patch = async (p: Parameters<typeof setAp.mutateAsync>[0]) => {
    try { await setAp.mutateAsync(p); toast.success(t("ai.autopilot.saved")); }
    catch (e) { toast.error((e as Error).message); }
  };

  const nextRun = ov ? new Date(ov.nextDailyRunAt).toLocaleString(locale === "tr" ? "tr-TR" : "en-US", { dateStyle: "medium", timeStyle: "short" }) : "—";
  const capsLeft = s && ov ? Math.max(0, s.dailyCap - ov.counts.today) : 0;

  const tiles = [
    { href: "/ai/campaign-builder", icon: Wand2, label: t("nav.aiBuilder"), v: t("ai.autopilot.tile.builder") },
    { href: "/ai/risk", icon: Gauge, label: t("nav.aiRisk"), v: ov ? t("ai.autopilot.tile.risk", { n: fmtNumber(ov.risk.profiles, locale), avg: ov.risk.avgScore == null ? "—" : String(ov.risk.avgScore) }) : "—" },
    { href: "/ai/orchestrator", icon: Activity, label: t("nav.aiOrchestrator"), v: ov ? t("ai.autopilot.tile.orch", { open: fmtNumber(ov.orchestrator.open, locale), launched: fmtNumber(ov.orchestrator.launched, locale) }) : "—" },
    { href: "/ai/micro-training", icon: GraduationCap, label: t("nav.aiMicroTraining"), v: ov ? t("ai.autopilot.tile.mt", { n: fmtNumber(ov.microTraining.total, locale), ack: fmtNumber(ov.microTraining.acknowledged, locale) }) : "—" },
    { href: "/ai/report-to-sim", icon: Inbox, label: t("nav.aiReportToSim"), v: ov ? t("ai.autopilot.tile.r2s", { n: fmtNumber(ov.reportToSim.generated, locale) }) : "—" },
    { href: "/ai/vishing", icon: PhoneCall, label: t("nav.aiVishing"), v: ov ? t("ai.autopilot.tile.vish", { n: fmtNumber(ov.vishing.awaitingApproval, locale) }) : "—" },
  ];

  const rails = [
    { ok: true, text: t("ai.rails.consent") },
    { ok: true, text: s ? t("ai.rails.caps", { d: s.dailyCap, w: s.weeklyCap }) : t("ai.rails.capsGeneric") },
    { ok: true, text: s ? t("ai.rails.cooldown", { n: s.cooldownDays }) : t("ai.rails.cooldownGeneric") },
    { ok: true, text: t("ai.rails.lookalike") },
    { ok: true, text: t("ai.rails.idempotent") },
    { ok: true, text: t("ai.rails.audit") },
    { ok: true, text: ov ? t("ai.rails.budget", { used: fmtNumber(ov.usage.calls, locale), cap: fmtNumber(ov.usage.cap, locale) }) : t("ai.rails.budgetGeneric") },
  ];

  return (
    <AppLayout title={t("ai.autopilot.title")}>
      <div className="space-y-6">
        <AiHeader
          icon={Bot}
          title={t("ai.autopilot.title")}
          lead={on ? t("ai.autopilot.leadOn") : t("ai.autopilot.leadOff")}
          settings={s}
          action={on
            ? <Button variant="outline" className="border-lure/40 text-lure hover:bg-lure/10" onClick={pause} disabled={setAp.isPending}><Pause className="w-4 h-4 mr-2" aria-hidden />{t("ai.autopilot.pauseBtn")}</Button>
            : <Button onClick={() => { setStep(1); setSetupOpen(true); }} disabled={isLoading}><Rocket className="w-4 h-4 mr-2" aria-hidden />{t("ai.autopilot.turnOn")}</Button>}
        />

        <DidDoingNext
          did={ov ? t("ai.autopilot.did", { n: fmtNumber(ov.actions24h, locale) }) : "…"}
          doing={on && ov
            ? t("ai.autopilot.doing", { n: fmtNumber(ov.risk.profiles, locale), open: fmtNumber(ov.orchestrator.open, locale), v: fmtNumber(ov.vishing.awaitingApproval, locale) })
            : t("ai.autopilot.doingOff")}
          next={on ? t("ai.autopilot.next", { when: nextRun, left: fmtNumber(capsLeft, locale) }) : t("ai.autopilot.nextOff")}
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatTile label={t("ai.autopilot.stat.actions")} value={ov ? fmtNumber(ov.actions24h, locale) : "—"} tone="text-glow" />
          <StatTile label={t("ai.autopilot.stat.sentToday")} value={ov ? `${fmtNumber(ov.counts.today, locale)} / ${s?.dailyCap ?? "—"}` : "—"} hint={t("ai.autopilot.stat.sentTodayHint")} />
          <StatTile label={t("ai.autopilot.stat.sentWeek")} value={ov ? `${fmtNumber(ov.counts.week, locale)} / ${s?.weeklyCap ?? "—"}` : "—"} />
          <StatTile label={t("ai.autopilot.stat.budget")} value={ov ? `${fmtNumber(ov.usage.calls, locale)} / ${fmtNumber(ov.usage.cap, locale)}` : "—"} hint={t("ai.autopilot.stat.budgetHint")} />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="border-border/60 lg:col-span-2">
            <CardContent className="p-5">
              <SectionTitle>{t("ai.autopilot.recent")}</SectionTitle>
              <AuditFeed items={audit} loading={auditLoading} limit={25} emptyText={on ? t("ai.autopilot.recentEmptyOn") : t("ai.autopilot.recentEmptyOff")} />
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="border-glow/30 bg-glow/5">
              <CardContent className="p-5">
                <SectionTitle>{t("ai.rails.title")}</SectionTitle>
                <ul className="space-y-2">
                  {rails.map((r, i) => (
                    <li key={i} className="flex gap-2 text-sm leading-snug">
                      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-glow" aria-hidden />
                      <span>{r.text}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="border-border/60">
              <CardContent className="p-5 space-y-4">
                <SectionTitle>{t("ai.autopilot.posture")}</SectionTitle>
                <div className="grid grid-cols-3 gap-2">
                  {POSTURES.map((p) => (
                    <button key={p} type="button" disabled={!s || setAp.isPending}
                      onClick={() => patch({ posture: p })}
                      className={cn("rounded-lg border px-2 py-2 text-xs font-semibold transition-colors", s?.posture === p ? "border-glow bg-glow/15 text-glow" : "border-border/60 hover:border-glow/40")}>
                      {t(`ai.posture.${p}`)}
                      <div className="text-[10px] font-normal text-muted-foreground mt-0.5">{POSTURE_CAPS[p].d}/{t("ai.posture.day")} · {POSTURE_CAPS[p].c}{t("ai.posture.dShort")}</div>
                    </button>
                  ))}
                </div>
                <div className="space-y-3 pt-1">
                  {([
                    ["vishingRequiresApproval", t("ai.autopilot.opt.vishingApproval"), true],
                    ["microTrainingOnClick", t("ai.autopilot.opt.mtClick"), false],
                    ["microTrainingOnSubmit", t("ai.autopilot.opt.mtSubmit"), false],
                    ["reportToSimAuto", t("ai.autopilot.opt.r2s"), false],
                    ["autoLaunchBuilder", t("ai.autopilot.opt.builder"), false],
                  ] as const).map(([k, label, safety]) => (
                    <label key={k} className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-1.5">{safety && <ShieldCheck className="w-3.5 h-3.5 text-glow" aria-hidden />}{label}</span>
                      <Switch checked={!!s?.[k]} disabled={!s || setAp.isPending} onCheckedChange={(v) => patch({ [k]: v })} aria-label={label} />
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div>
          <SectionTitle>{t("ai.autopilot.capabilities")}</SectionTitle>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {tiles.map((x) => (
              <button key={x.href} type="button" onClick={() => navigate(x.href)} className="text-left rounded-2xl border border-border/60 bg-reef/20 p-4 hover:border-glow/40 transition-colors">
                <div className="flex items-center gap-2 mb-1.5"><x.icon className="w-4 h-4 text-primary" aria-hidden /><span className="font-semibold text-sm">{x.label}</span><ArrowRight className="w-3.5 h-3.5 ml-auto text-muted-foreground" aria-hidden /></div>
                <div className="text-xs text-muted-foreground">{x.v}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <Dialog open={setupOpen} onOpenChange={(o) => { setSetupOpen(o); if (!o) setStep(1); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{t("ai.setup.title")} <span className="text-muted-foreground text-base font-normal">{step}/2</span></DialogTitle>
            <DialogDescription>{step === 1 ? t("ai.setup.step1Desc") : t("ai.setup.step2Desc")}</DialogDescription>
          </DialogHeader>
          {step === 1 ? (
            <div className="space-y-4">
              {ov?.enrollment.ok ? (
                <div className="rounded-lg border border-glow/30 bg-glow/5 p-3 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-glow mb-1"><CheckCircle2 className="w-4 h-4" aria-hidden />{t("ai.setup.domainsOk")}</div>
                  <div className="text-muted-foreground font-mono text-xs">{ov.enrollment.domains.join(", ")}</div>
                  <p className="text-muted-foreground mt-2">{t("ai.setup.consentNote")}</p>
                </div>
              ) : (
                <div className="rounded-lg border border-amber-glow/40 bg-amber-glow/5 p-3 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-amber-glow mb-1"><AlertTriangle className="w-4 h-4" aria-hidden />{t("ai.setup.domainsMissing")}</div>
                  <p className="text-muted-foreground">{t("ai.setup.domainsMissingBody")}</p>
                  <Button size="sm" variant="outline" className="mt-2" onClick={() => navigate("/settings")}>{t("ai.setup.goVerify")}</Button>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setSetupOpen(false)}>{t("common.cancel")}</Button>
                <Button disabled={!ov?.enrollment.ok} onClick={() => setStep(2)}>{t("ai.setup.continue")}<ArrowRight className="w-4 h-4 ml-1.5" aria-hidden /></Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-2">
                {POSTURES.map((p) => (
                  <button key={p} type="button" onClick={() => setPosture(p)}
                    className={cn("text-left rounded-xl border p-3 transition-colors", posture === p ? "border-glow bg-glow/10" : "border-border/60 hover:border-glow/40")}>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{t(`ai.posture.${p}`)}</span>
                      {p === "standard" && <span className="text-[10px] uppercase tracking-wider text-glow font-bold">{t("ai.setup.recommended")}</span>}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">{t(`ai.posture.${p}Desc`, { d: POSTURE_CAPS[p].d, w: POSTURE_CAPS[p].w, c: POSTURE_CAPS[p].c })}</div>
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{t("ai.setup.defaultsNote")}</p>
              <div className="flex justify-between gap-2">
                <Button variant="ghost" onClick={() => setStep(1)}>{t("ai.setup.back")}</Button>
                <Button onClick={enable} disabled={setAp.isPending}><Rocket className="w-4 h-4 mr-2" aria-hidden />{t("ai.setup.finish")}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
