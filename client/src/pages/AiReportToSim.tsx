// PS-AI-UI — Report-to-Simulation: user-reported suspicious emails → extracted tactics + threat-
// intel tags → a generated LOOKALIKE template (never the real brand). Paste a reported email to
// generate from it; "Convert" accepts the template; "Build campaign" sends it to top-risk people.
import AppLayout from "@/components/AppLayout";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Inbox, Sparkles, CheckCircle2, Rocket, Tag, Download, Puzzle } from "lucide-react";
import { useT, useLocale, fmtDate, fmtNumber } from "@/i18n";
import { useAiOverview, useAiAudit, useReportedTemplates, useReportToSim, useConvertReported, useCreateCampaign, useSetAutopilot } from "@/lib/aiApi";
import { AiHeader, DidDoingNext, AuditFeed, SectionTitle, AiEmpty, LookalikeBadge } from "@/components/ai/AiKit";
import { attackLabel } from "./AiRisk";

export default function AiReportToSim() {
  const t = useT();
  const { locale } = useLocale();
  const { orgId } = useActiveOrg();
  const [, navigate] = useLocation();
  const { data: ov } = useAiOverview(orgId);
  const { data: items, isLoading } = useReportedTemplates(orgId);
  const { data: audit, isLoading: auditLoading } = useAiAudit(orgId, "report_to_sim", 15);
  const submit = useReportToSim(orgId, locale);
  const convert = useConvertReported(orgId);
  const create = useCreateCampaign(orgId, locale);
  const setAp = useSetAutopilot(orgId);

  const [subject, setSubject] = useState("");
  const [sender, setSender] = useState("");
  const [body, setBody] = useState("");

  const s = ov?.settings;
  const on = !!s?.enabled;

  const onSubmit = async () => {
    if (!subject.trim() && !body.trim()) { toast.error(t("ai.r2s.needInput")); return; }
    const m = sender.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
    try {
      const r = await submit.mutateAsync({ subject: subject.trim() || undefined, senderDisplay: m ? m[1] : undefined, senderAddress: m ? m[2] : sender.trim() || undefined, bodyExcerpt: body.trim() || undefined });
      if (r.generatedTemplateId) toast.success(t("ai.r2s.generatedToast", { tags: r.threatIntelTags.slice(0, 3).join(", ") }));
      else toast.success(t("ai.r2s.extractedToast"));
      setSubject(""); setSender(""); setBody("");
    } catch (e) { toast.error((e as Error).message); }
  };
  const onConvert = async (id: number) => { try { await convert.mutateAsync(id); toast.success(t("ai.r2s.converted")); } catch (e) { toast.error((e as Error).message); } };
  const onBuild = async (templateId: number) => {
    try {
      const r = await create.mutateAsync({ templateId, targetMode: "top_risk", launch: false });
      toast.success(t("ai.builder.draftSaved"));
      navigate(`/campaigns/${r.campaignId}`);
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <AppLayout title={t("ai.r2s.title")}>
      <div className="space-y-6">
        <AiHeader icon={Inbox} title={t("ai.r2s.title")} lead={t("ai.r2s.lead")} settings={s} />
        <DidDoingNext
          did={t("ai.r2s.did", { n: fmtNumber(ov?.reportToSim.generated ?? 0, locale) })}
          doing={on && s?.reportToSimAuto ? t("ai.r2s.doingOn") : t("ai.r2s.doingOff")}
          next={t("ai.r2s.next")}
        />

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-border/60">
              <CardContent className="p-5 space-y-3">
                <SectionTitle>{t("ai.r2s.submitTitle")}</SectionTitle>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5"><Label htmlFor="r2s-subject">{t("ai.r2s.subject")}</Label><Input id="r2s-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={500} /></div>
                  <div className="space-y-1.5"><Label htmlFor="r2s-sender">{t("ai.r2s.sender")}</Label><Input id="r2s-sender" value={sender} onChange={(e) => setSender(e.target.value)} placeholder={t("ai.r2s.senderPh")} maxLength={320} /></div>
                </div>
                <div className="space-y-1.5"><Label htmlFor="r2s-body">{t("ai.r2s.body")}</Label><Textarea id="r2s-body" rows={6} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("ai.r2s.bodyPh")} maxLength={8000} /></div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <p className="text-xs text-muted-foreground flex-1">{t("ai.r2s.guardNote")}</p>
                  <Button onClick={onSubmit} disabled={submit.isPending}><Sparkles className="w-4 h-4 mr-2" aria-hidden />{submit.isPending ? t("ai.r2s.analyzing") : t("ai.r2s.generate")}</Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/60">
              <CardContent className="p-5">
                <SectionTitle right={<Badge variant="outline">{fmtNumber(items?.length ?? 0, locale)}</Badge>}>{t("ai.r2s.list")}</SectionTitle>
                {isLoading ? <div className="text-sm text-muted-foreground py-6 text-center">{t("ai.common.loading")}</div>
                  : !items?.length ? <AiEmpty icon={Inbox} title={t("ai.r2s.emptyTitle")} body={t("ai.r2s.emptyBody")} />
                  : (
                    <ul className="divide-y divide-border/50">
                      {items.map((r) => (
                        <li key={r.id} className="py-4 flex flex-col md:flex-row md:items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="font-semibold">{r.template?.name ?? t("ai.r2s.noTemplate")}</span>
                              <Badge variant="outline" className={r.status === "converted" ? "border-glow/40 text-glow" : r.status === "template_generated" ? "border-sky-glow/40 text-sky-glow" : "border-border/60 text-muted-foreground"}>{t(`ai.r2s.status.${r.status}`)}</Badge>
                              {r.confidence != null && <span className="text-[11px] text-muted-foreground">{t("ai.r2s.confidence", { n: Math.round(r.confidence * 100) })}</span>}
                            </div>
                            {r.template && <div className="text-xs text-muted-foreground mb-1.5">{r.template.senderName ? `${r.template.senderName} · ` : ""}{r.template.subject} · {attackLabel(t, r.template.attackType)} · {t(`ai.diff.${r.template.difficulty}`)}</div>}
                            <div className="flex flex-wrap gap-1.5">
                              {(r.threatIntelTags ?? []).map((tag) => <span key={tag} className="inline-flex items-center gap-1 rounded-md bg-reef/40 border border-border/60 px-1.5 py-0.5 text-[11px] font-mono"><Tag className="w-3 h-3" aria-hidden />{tag}</span>)}
                              {r.extractedTtps?.impersonatedType && <span className="inline-flex rounded-md bg-amber-glow/10 border border-amber-glow/30 px-1.5 py-0.5 text-[11px] text-amber-glow">{t("ai.r2s.impersonated", { x: r.extractedTtps.impersonatedType })}</span>}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-1.5">{fmtDate(r.createdAt, locale)} · {r.language.toUpperCase()}</div>
                            {r.template && <div className="mt-2"><LookalikeBadge /></div>}
                          </div>
                          <div className="flex md:flex-col gap-2 shrink-0">
                            {r.generatedTemplateId && r.status !== "converted" && <Button size="sm" variant="outline" onClick={() => onConvert(r.id)} disabled={convert.isPending}><CheckCircle2 className="w-3.5 h-3.5 mr-1.5" aria-hidden />{t("ai.r2s.convert")}</Button>}
                            {r.generatedTemplateId && <Button size="sm" onClick={() => onBuild(r.generatedTemplateId!)} disabled={create.isPending}><Rocket className="w-3.5 h-3.5 mr-1.5" aria-hidden />{t("ai.r2s.buildCampaign")}</Button>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="border-border/60">
              <CardContent className="p-5 space-y-3">
                <SectionTitle>{t("ai.r2s.addins.title")}</SectionTitle>
                <p className="text-xs text-muted-foreground leading-relaxed">{t("ai.r2s.addins.note")}</p>
                <div className="flex flex-col gap-2">
                  <a href="/outlook-addin/manifest.xml" download className="inline-flex items-center gap-2 text-sm text-sky-glow hover:underline">
                    <Download className="w-3.5 h-3.5" aria-hidden />{t("ai.r2s.addins.outlook")}
                  </a>
                  <a href="/zimbra-zimlet/com_phishsimai_report.zip" download className="inline-flex items-center gap-2 text-sm text-sky-glow hover:underline">
                    <Puzzle className="w-3.5 h-3.5" aria-hidden />{t("ai.r2s.addins.zimbra")}
                  </a>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{t("ai.r2s.addins.install")}</p>
              </CardContent>
            </Card>
            <Card className="border-glow/30 bg-glow/5">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-semibold text-sm">{t("ai.autopilot.opt.r2s")}</div>
                  <Switch checked={!!s?.reportToSimAuto} disabled={!s || setAp.isPending} onCheckedChange={async (v) => { try { await setAp.mutateAsync({ reportToSimAuto: v }); toast.success(t("ai.autopilot.saved")); } catch (e) { toast.error((e as Error).message); } }} />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{on ? t("ai.r2s.autoNoteOn") : t("ai.r2s.autoNoteOff")}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{t("ai.r2s.sourceNote")}</p>
              </CardContent>
            </Card>
            <Card className="border-border/60">
              <CardContent className="p-5">
                <SectionTitle>{t("ai.r2s.recent")}</SectionTitle>
                <AuditFeed items={audit} loading={auditLoading} limit={10} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
