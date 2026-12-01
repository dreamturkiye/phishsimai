// PS-AI-UI — Instant Micro-Training: every generated 60–90s module (who, why, when, completed),
// preview of the content the employee saw, and the auto-trigger settings (on click / on submit).
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { GraduationCap, CheckCircle2, Clock, Eye } from "lucide-react";
import { useT, useLocale, fmtDate, fmtNumber } from "@/i18n";
import { useAiOverview, useAiAudit, useMicroTrainingMoments, useSetAutopilot, type MicroTrainingMoment } from "@/lib/aiApi";
import { AiHeader, DidDoingNext, AuditFeed, StatTile, SectionTitle, AiEmpty } from "@/components/ai/AiKit";

export default function AiMicroTraining() {
  const t = useT();
  const { locale } = useLocale();
  const { orgId } = useActiveOrg();
  const [, navigate] = useLocation();
  const { data: ov } = useAiOverview(orgId);
  const { data: moments, isLoading } = useMicroTrainingMoments(orgId);
  const { data: audit, isLoading: auditLoading } = useAiAudit(orgId, "micro_training", 15);
  const { data: targets = [] } = trpc.targets.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const setAp = useSetAutopilot(orgId);
  const [preview, setPreview] = useState<MicroTrainingMoment | null>(null);
  const tmap = useMemo(() => new Map(targets.map((x) => [x.id, `${x.firstName} ${x.lastName}`.trim()])), [targets]);

  const s = ov?.settings;
  const on = !!s?.enabled;
  const total = moments?.length ?? 0;
  const acked = moments?.filter((m) => m.acknowledgedAt).length ?? 0;
  const rate = total ? Math.round((acked / total) * 100) : 0;

  const patch = async (p: Parameters<typeof setAp.mutateAsync>[0]) => {
    try { await setAp.mutateAsync(p); toast.success(t("ai.autopilot.saved")); } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <AppLayout title={t("ai.mt.title")}>
      <div className="space-y-6">
        <AiHeader icon={GraduationCap} title={t("ai.mt.title")} lead={t("ai.mt.lead")} settings={s} />
        <DidDoingNext
          did={t("ai.mt.did", { n: fmtNumber(ov?.microTraining.last7d ?? 0, locale) })}
          doing={on && (s?.microTrainingOnClick || s?.microTrainingOnSubmit) ? t("ai.mt.doingOn") : t("ai.mt.doingOff")}
          next={t("ai.mt.next")}
        />
        <div className="grid grid-cols-3 gap-3">
          <StatTile label={t("ai.mt.statTotal")} value={fmtNumber(total, locale)} />
          <StatTile label={t("ai.mt.statAck")} value={fmtNumber(acked, locale)} tone="text-glow" />
          <StatTile label={t("ai.mt.statRate")} value={`${rate}%`} tone={rate >= 60 ? "text-glow" : "text-amber-glow"} />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="border-border/60 lg:col-span-2">
            <CardContent className="p-5">
              <SectionTitle>{t("ai.mt.list")}</SectionTitle>
              {isLoading ? <div className="text-sm text-muted-foreground py-6 text-center">{t("ai.common.loading")}</div>
                : !total ? <AiEmpty icon={GraduationCap} title={t("ai.mt.emptyTitle")} body={on ? t("ai.mt.emptyBodyOn") : t("ai.mt.emptyBodyOff")} actionLabel={on ? undefined : t("ai.orch.goAutopilot")} onAction={() => navigate("/ai/autopilot")} />
                : (
                  <div className="overflow-x-auto -mx-2">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t("ai.mt.colEmployee")}</TableHead>
                          <TableHead>{t("ai.mt.colTrigger")}</TableHead>
                          <TableHead className="hidden md:table-cell">{t("ai.mt.colModule")}</TableHead>
                          <TableHead>{t("ai.mt.colCreated")}</TableHead>
                          <TableHead>{t("ai.mt.colStatus")}</TableHead>
                          <TableHead className="w-10" />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {moments!.map((m) => (
                          <TableRow key={m.id}>
                            <TableCell className="font-medium">{tmap.get(m.targetId) ?? `#${m.targetId}`}</TableCell>
                            <TableCell><Badge variant="outline" className={m.trigger === "credential_submit" ? "border-lure/40 text-lure" : "border-amber-glow/40 text-amber-glow"}>{t(`ai.mt.trigger.${m.trigger}`)}</Badge></TableCell>
                            <TableCell className="hidden md:table-cell text-sm"><div className="line-clamp-1">{m.title}</div><div className="text-[11px] text-muted-foreground">{m.estimatedSeconds}s · {m.language.toUpperCase()}</div></TableCell>
                            <TableCell className="text-xs text-muted-foreground">{fmtDate(m.createdAt, locale)}</TableCell>
                            <TableCell>{m.acknowledgedAt ? <span className="inline-flex items-center gap-1 text-xs text-glow"><CheckCircle2 className="w-3.5 h-3.5" aria-hidden />{t("ai.mt.completed")}</span> : <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Clock className="w-3.5 h-3.5" aria-hidden />{t("ai.mt.delivered")}</span>}</TableCell>
                            <TableCell><button type="button" className="text-sky-glow hover:underline inline-flex items-center gap-1 text-xs" onClick={() => setPreview(m)}><Eye className="w-3.5 h-3.5" aria-hidden />{t("ai.mt.preview")}</button></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="border-glow/30 bg-glow/5">
              <CardContent className="p-5 space-y-3">
                <SectionTitle>{t("ai.mt.settings")}</SectionTitle>
                <label className="flex items-center justify-between gap-3 text-sm"><span>{t("ai.autopilot.opt.mtClick")}</span><Switch checked={!!s?.microTrainingOnClick} disabled={!s || setAp.isPending} onCheckedChange={(v) => patch({ microTrainingOnClick: v })} /></label>
                <label className="flex items-center justify-between gap-3 text-sm"><span>{t("ai.autopilot.opt.mtSubmit")}</span><Switch checked={!!s?.microTrainingOnSubmit} disabled={!s || setAp.isPending} onCheckedChange={(v) => patch({ microTrainingOnSubmit: v })} /></label>
                <p className="text-xs text-muted-foreground leading-relaxed">{on ? t("ai.mt.settingsNoteOn") : t("ai.mt.settingsNoteOff")}</p>
              </CardContent>
            </Card>
            <Card className="border-border/60">
              <CardContent className="p-5">
                <SectionTitle>{t("ai.mt.recent")}</SectionTitle>
                <AuditFeed items={audit} loading={auditLoading} limit={10} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="sm:max-w-xl">
          {preview && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">{preview.title}</DialogTitle>
                <DialogDescription>{t("ai.mt.previewDesc", { s: preview.estimatedSeconds, who: tmap.get(preview.targetId) ?? `#${preview.targetId}` })}</DialogDescription>
              </DialogHeader>
              {!!preview.cuesMissed?.length && (
                <div className="rounded-lg border border-lure/30 bg-lure/5 p-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-lure mb-1">{t("ai.mt.cues")}</div>
                  <ul className="list-disc pl-5 text-sm space-y-0.5">{preview.cuesMissed.map((c, i) => <li key={i}>{c}</li>)}</ul>
                </div>
              )}
              <div className="text-sm leading-relaxed whitespace-pre-wrap max-h-[50vh] overflow-y-auto">{preview.bodyMarkdown}</div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
