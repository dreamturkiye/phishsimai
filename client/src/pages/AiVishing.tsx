// PS-AI-UI — Vishing: pick an ENROLLED employee only → generate the script (locale language) →
// synthesize a GENERIC synthetic voice (no real-person cloning, no video) → audio preview →
// human approval gate. The picker is fed by /api/ai/targets/enrolled, so an unenrolled person
// can never be offered; the server re-checks on generate (assertVishingTargetEnrolled).
import AppLayout from "@/components/AppLayout";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { PhoneCall, Sparkles, Volume2, CheckCircle2, XCircle, ShieldCheck, Play } from "lucide-react";
import { useT, useLocale, fmtDate, fmtNumber } from "@/i18n";
import { useAiOverview, useAiAudit, useVishingList, useEnrolledTargets, useVishingScript, useVishingSynthesize, useVishingDecide, useSetAutopilot, type VishingSim } from "@/lib/aiApi";
import { AiHeader, DidDoingNext, AuditFeed, SectionTitle, AiEmpty, LookalikeBadge } from "@/components/ai/AiKit";

export default function AiVishing() {
  const t = useT();
  const { locale } = useLocale();
  const { orgId } = useActiveOrg();
  const [, navigate] = useLocation();
  const { data: ov } = useAiOverview(orgId);
  const { data: sims, isLoading } = useVishingList(orgId);
  const { data: enrolled } = useEnrolledTargets(orgId);
  const { data: audit, isLoading: auditLoading } = useAiAudit(orgId, "vishing", 15);
  const gen = useVishingScript(orgId, locale);
  const synth = useVishingSynthesize(orgId);
  const decide = useVishingDecide(orgId);
  const setAp = useSetAutopilot(orgId);

  const [targetId, setTargetId] = useState<string>("");
  const [scenario, setScenario] = useState("");
  const [audioUrls, setAudioUrls] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const s = ov?.settings;
  const requireApproval = s?.vishingRequiresApproval ?? true;
  const targets = enrolled?.targets ?? [];
  const tmap = useMemo(() => new Map(targets.map((x) => [x.id, `${x.firstName} ${x.lastName}`.trim()])), [targets]);
  const list = useMemo(() => [...(sims ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()), [sims]);
  const awaiting = list.filter((v) => v.status === "awaiting_approval" || v.status === "audio_ready");

  const onGenerate = async () => {
    if (!targetId) { toast.error(t("ai.vish.needTarget")); return; }
    if (scenario.trim().length < 8) { toast.error(t("ai.vish.needScenario")); return; }
    try {
      const v = await gen.mutateAsync({ scenario: scenario.trim(), targetId: Number(targetId) });
      toast.success(t("ai.vish.scriptReady"));
      setScenario("");
      // Autopilot promise: voice follows automatically.
      await onSynth(v.id);
    } catch (e) { toast.error((e as Error).message); }
  };
  const onSynth = async (id: number) => {
    setBusyId(id);
    try { const r = await synth.mutateAsync(id); setAudioUrls((m) => ({ ...m, [id]: r.url })); toast.success(t("ai.vish.audioReady")); }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusyId(null); }
  };
  const onDecide = async (id: number, decision: "approve" | "reject") => {
    try { await decide.mutateAsync({ vishingId: id, decision }); toast.success(decision === "approve" ? t("ai.vish.approved") : t("ai.vish.rejected")); }
    catch (e) { toast.error((e as Error).message); }
  };

  return (
    <AppLayout title={t("ai.vish.title")}>
      <div className="space-y-6">
        <AiHeader icon={PhoneCall} title={t("ai.vish.title")} lead={t("ai.vish.lead")} settings={s} />
        <DidDoingNext
          did={t("ai.vish.did", { n: fmtNumber(ov?.vishing.total ?? 0, locale) })}
          doing={s?.enabled ? t("ai.vish.doingOn") : t("ai.vish.doingOff")}
          next={awaiting.length ? t("ai.vish.nextApprove", { n: fmtNumber(awaiting.length, locale) }) : t("ai.vish.nextNone")}
        />

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-border/60">
              <CardContent className="p-5 space-y-4">
                <SectionTitle>{t("ai.vish.createTitle")}</SectionTitle>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>{t("ai.vish.target")}</Label>
                    <Select value={targetId} onValueChange={setTargetId}>
                      <SelectTrigger><SelectValue placeholder={targets.length ? t("ai.vish.pickTarget") : t("ai.vish.noEnrolled")} /></SelectTrigger>
                      <SelectContent>
                        {targets.map((x) => <SelectItem key={x.id} value={String(x.id)}>{x.firstName} {x.lastName} · {x.email}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1"><ShieldCheck className="w-3 h-3 text-glow" aria-hidden />{t("ai.vish.enrolledOnly", { n: fmtNumber(targets.length, locale) })}</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="vish-scn">{t("ai.vish.scenario")}</Label>
                    <Textarea id="vish-scn" rows={3} value={scenario} onChange={(e) => setScenario(e.target.value)} placeholder={t("ai.vish.scenarioPh")} maxLength={600} />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <p className="text-xs text-muted-foreground flex-1">{t("ai.vish.voiceNote")}</p>
                  <Button onClick={onGenerate} disabled={gen.isPending || synth.isPending || !targets.length}><Sparkles className="w-4 h-4 mr-2" aria-hidden />{gen.isPending ? t("ai.vish.generating") : t("ai.vish.generate")}</Button>
                </div>
                {!targets.length && <Button variant="outline" size="sm" onClick={() => navigate("/targets")}>{t("ai.vish.addEnrolled")}</Button>}
              </CardContent>
            </Card>

            <Card className="border-border/60">
              <CardContent className="p-5">
                <SectionTitle right={<Badge variant="outline">{fmtNumber(list.length, locale)}</Badge>}>{t("ai.vish.list")}</SectionTitle>
                {isLoading ? <div className="text-sm text-muted-foreground py-6 text-center">{t("ai.common.loading")}</div>
                  : !list.length ? <AiEmpty icon={PhoneCall} title={t("ai.vish.emptyTitle")} body={t("ai.vish.emptyBody")} />
                  : (
                    <ul className="divide-y divide-border/50">
                      {list.map((v) => <SimRow key={v.id} v={v} who={v.targetId ? tmap.get(v.targetId) ?? `#${v.targetId}` : t("ai.vish.noTargetLabel")} audioUrl={audioUrls[v.id] ?? v.audioUrl ?? undefined} busy={busyId === v.id} onSynth={() => onSynth(v.id)} onDecide={(d) => onDecide(v.id, d)} requireApproval={requireApproval} />)}
                    </ul>
                  )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="border-glow/30 bg-glow/5">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-semibold text-sm flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-glow" aria-hidden />{t("ai.autopilot.opt.vishingApproval")}</div>
                  <Switch checked={requireApproval} disabled={!s || setAp.isPending} onCheckedChange={async (val) => { try { await setAp.mutateAsync({ vishingRequiresApproval: val }); toast.success(t("ai.autopilot.saved")); } catch (e) { toast.error((e as Error).message); } }} />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{t("ai.vish.gateNote")}</p>
                <ul className="space-y-1.5 text-xs">
                  {[t("ai.vish.rule1"), t("ai.vish.rule2"), t("ai.vish.rule3"), t("ai.vish.rule4")].map((x, i) => <li key={i} className="flex gap-2"><CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0 text-glow" aria-hidden /><span>{x}</span></li>)}
                </ul>
              </CardContent>
            </Card>
            <Card className="border-border/60">
              <CardContent className="p-5">
                <SectionTitle>{t("ai.vish.recent")}</SectionTitle>
                <AuditFeed items={audit} loading={auditLoading} limit={10} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function SimRow({ v, who, audioUrl, busy, onSynth, onDecide, requireApproval }: { v: VishingSim; who: string; audioUrl?: string; busy: boolean; onSynth: () => void; onDecide: (d: "approve" | "reject") => void; requireApproval: boolean }) {
  const t = useT();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const tone = v.status === "approved" ? "border-glow/40 text-glow" : v.status === "awaiting_approval" || v.status === "audio_ready" ? "border-amber-glow/40 text-amber-glow" : v.status === "rejected" || v.status === "failed" ? "border-lure/40 text-lure" : "border-border/60 text-muted-foreground";
  const canApprove = ["audio_ready", "awaiting_approval", "script_ready"].includes(v.status);
  return (
    <li className="py-4">
      <div className="flex flex-col md:flex-row md:items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-semibold">{who}</span>
            <Badge variant="outline" className={tone}>{t(`ai.vish.status.${v.status}`)}</Badge>
            <span className="text-[11px] text-muted-foreground">{fmtDate(v.createdAt, locale)} · {v.language.toUpperCase()}{v.durationSeconds ? ` · ~${v.durationSeconds}s` : ""}</span>
          </div>
          {v.callerPretext && <div className="text-xs text-muted-foreground mb-1">{t("ai.vish.pretext")}: {v.callerPretext}</div>}
          <div className="text-xs text-muted-foreground line-clamp-1">{v.scenario}</div>
          <button type="button" className="text-xs text-sky-glow hover:underline mt-1" onClick={() => setOpen((o) => !o)}>{open ? t("ai.vish.hideScript") : t("ai.vish.showScript")}</button>
          {open && <div className="mt-2 rounded-lg border border-border/60 bg-reef/20 p-3 text-sm whitespace-pre-wrap leading-relaxed">{v.scriptText}</div>}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <LookalikeBadge />
            {audioUrl && <audio controls preload="none" src={audioUrl} className="h-8 max-w-full" aria-label={t("ai.vish.audioPreview")} />}
          </div>
        </div>
        <div className="flex md:flex-col gap-2 shrink-0">
          {!audioUrl && v.status !== "rejected" && <Button size="sm" variant="outline" onClick={onSynth} disabled={busy}><Volume2 className="w-3.5 h-3.5 mr-1.5" aria-hidden />{busy ? t("ai.vish.synthesizing") : t("ai.vish.synthesize")}</Button>}
          {canApprove && <Button size="sm" onClick={() => onDecide("approve")}><CheckCircle2 className="w-3.5 h-3.5 mr-1.5" aria-hidden />{requireApproval ? t("ai.vish.approve") : t("ai.vish.markReady")}</Button>}
          {canApprove && <Button size="sm" variant="ghost" onClick={() => onDecide("reject")}><XCircle className="w-3.5 h-3.5 mr-1.5" aria-hidden />{t("ai.vish.reject")}</Button>}
          {v.status === "approved" && <span className="text-[11px] text-muted-foreground flex items-center gap-1"><Play className="w-3 h-3" aria-hidden />{t("ai.vish.approvedNote")}</span>}
        </div>
      </div>
    </li>
  );
}
