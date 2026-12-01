// PS-AI-UI — Campaign Builder: ONE sentence → email + landing page (+ SMS / vishing script) →
// a COMPLETE campaign (AI picks enrolled targets by risk) → one click to launch or schedule.
// Guardrails surfaced: the backend's lookalike-only assertion (a real brand is a 422, never shown).
import AppLayout from "@/components/AppLayout";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useLocation } from "wouter";
import { useState } from "react";
import { toast } from "sonner";
import { Wand2, Rocket, Save, CalendarClock, Mail, Globe, MessageSquare, PhoneCall, Sparkles, Users } from "lucide-react";
import { useT, useLocale, fmtNumber } from "@/i18n";
import { useAiOverview, useAiAudit, useBuildCampaign, useCreateCampaign, useEnrolledTargets, type BuiltCampaign } from "@/lib/aiApi";
import { AiHeader, DidDoingNext, AuditFeed, LookalikeBadge, HtmlPreview, SectionTitle, AiEmpty } from "@/components/ai/AiKit";

export default function AiCampaignBuilder() {
  const t = useT();
  const { locale } = useLocale();
  const { orgId } = useActiveOrg();
  const [, navigate] = useLocation();
  const { data: ov } = useAiOverview(orgId);
  const { data: audit, isLoading: auditLoading } = useAiAudit(orgId, "builder", 20);
  const { data: enrolled } = useEnrolledTargets(orgId);
  const build = useBuildCampaign(orgId, locale);
  const create = useCreateCampaign(orgId, locale);

  const [sentence, setSentence] = useState("");
  const [includeSms, setIncludeSms] = useState(false);
  const [includeVishing, setIncludeVishing] = useState(false);
  const [built, setBuilt] = useState<BuiltCampaign | null>(null);
  const [targetMode, setTargetMode] = useState<"top_risk" | "all_enrolled">("top_risk");
  const [scheduledAt, setScheduledAt] = useState("");

  const autopilotOn = !!ov?.settings.enabled;
  const enrolledCount = enrolled?.targets.length ?? 0;
  const topRiskCount = ov?.risk.topRisk ?? 0;

  const examples = [t("ai.builder.ex1"), t("ai.builder.ex2"), t("ai.builder.ex3")];

  const onGenerate = async () => {
    if (sentence.trim().length < 8) { toast.error(t("ai.builder.tooShort")); return; }
    try {
      const b = await build.mutateAsync({ sentence: sentence.trim(), includeSms, includeVishing });
      setBuilt(b);
      toast.success(t("ai.builder.generated", { brand: b.lookalikeBrand }));
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const onCreate = async (launch: boolean) => {
    if (!built) return;
    const when = !launch && scheduledAt ? new Date(scheduledAt).getTime() : null;
    try {
      const r = await create.mutateAsync({ built, targetMode, scheduledAt: when, launch });
      if (r.launched) toast.success(t("ai.builder.launched", { n: fmtNumber(r.sent ?? 0, locale) }));
      else if (r.status === "scheduled") toast.success(t("ai.builder.scheduled"));
      else toast.success(t("ai.builder.draftSaved"));
      navigate(`/campaigns/${r.campaignId}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const onSaveTemplate = async () => {
    if (!built) return;
    try {
      // Saving as a template without a campaign = create with the admin's own target list later.
      const r = await create.mutateAsync({ built, targetMode: "all_enrolled", launch: false });
      toast.success(t("ai.builder.templateSaved"));
      navigate(`/campaigns/${r.campaignId}`);
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <AppLayout title={t("ai.builder.title")}>
      <div className="space-y-6">
        <AiHeader
          icon={Wand2}
          title={t("ai.builder.title")}
          lead={t("ai.builder.lead")}
          settings={ov?.settings}
        />
        <DidDoingNext
          did={ov ? t("ai.builder.did", { n: fmtNumber(audit?.filter((a) => a.action === "campaign_launched" || a.action === "campaign_created").length ?? 0, locale) }) : "…"}
          doing={autopilotOn ? t("ai.builder.doingOn") : t("ai.builder.doingOff")}
          next={enrolledCount ? t("ai.builder.next", { n: fmtNumber(topRiskCount || enrolledCount, locale) }) : t("ai.builder.nextNoTargets")}
        />

        <Card className="border-border/60">
          <CardContent className="p-5 space-y-4">
            <Label htmlFor="ai-sentence" className="text-sm font-semibold">{t("ai.builder.promptLabel")}</Label>
            <Textarea id="ai-sentence" value={sentence} onChange={(e) => setSentence(e.target.value)} rows={3} placeholder={t("ai.builder.placeholder")} className="text-base" maxLength={1000} />
            <div className="flex flex-wrap gap-2">
              {examples.map((ex) => (
                <button key={ex} type="button" onClick={() => setSentence(ex)} className="text-xs rounded-full border border-border/60 px-3 py-1 text-muted-foreground hover:border-glow/40 hover:text-foreground">{ex}</button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <label className="flex items-center gap-2 text-sm"><Checkbox checked={includeSms} onCheckedChange={(v) => setIncludeSms(!!v)} /> {t("ai.builder.includeSms")}</label>
              <label className="flex items-center gap-2 text-sm"><Checkbox checked={includeVishing} onCheckedChange={(v) => setIncludeVishing(!!v)} /> {t("ai.builder.includeVishing")}</label>
              <Button className="sm:ml-auto" onClick={onGenerate} disabled={build.isPending}>
                <Sparkles className="w-4 h-4 mr-2" aria-hidden />{build.isPending ? t("ai.builder.generating") : t("ai.builder.generate")}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">{t("ai.builder.guardNote")}</p>
          </CardContent>
        </Card>

        {build.isPending && (
          <div className="rounded-2xl border border-border/60 p-8 text-center text-sm text-muted-foreground animate-pulse">{t("ai.builder.generatingLong")}</div>
        )}

        {!built && !build.isPending && (
          <AiEmpty icon={Wand2} title={t("ai.builder.emptyTitle")} body={t("ai.builder.emptyBody")} />
        )}

        {built && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-xl font-extrabold">{built.name}</h3>
                <Badge variant="outline">{t(`cp.attack.${built.attackType}`) || built.attackType}</Badge>
                <Badge variant="outline">{t(`cp.diff.${built.difficulty}`)}</Badge>
                <LookalikeBadge brand={built.lookalikeBrand} domain={built.lookalikeDomain} />
              </div>
              <Tabs defaultValue="email">
                <TabsList>
                  <TabsTrigger value="email"><Mail className="w-3.5 h-3.5 mr-1.5" aria-hidden />{t("ai.builder.tabEmail")}</TabsTrigger>
                  <TabsTrigger value="landing"><Globe className="w-3.5 h-3.5 mr-1.5" aria-hidden />{t("ai.builder.tabLanding")}</TabsTrigger>
                  {built.sms && <TabsTrigger value="sms"><MessageSquare className="w-3.5 h-3.5 mr-1.5" aria-hidden />SMS</TabsTrigger>}
                  {built.vishingScript && <TabsTrigger value="vishing"><PhoneCall className="w-3.5 h-3.5 mr-1.5" aria-hidden />{t("ai.builder.tabVishing")}</TabsTrigger>}
                </TabsList>
                <TabsContent value="email" className="space-y-2">
                  <div className="rounded-lg border border-border/60 bg-reef/20 p-3 text-sm">
                    <div><span className="text-muted-foreground">{t("ai.builder.from")}:</span> <span className="font-medium">{built.emailSenderName}</span></div>
                    <div><span className="text-muted-foreground">{t("ai.builder.subject")}:</span> <span className="font-medium">{built.emailSubject}</span></div>
                  </div>
                  <HtmlPreview html={built.emailHtml} title={t("ai.builder.tabEmail")} className="h-[480px]" />
                </TabsContent>
                <TabsContent value="landing">
                  <HtmlPreview html={built.landingPageHtml} title={t("ai.builder.tabLanding")} className="h-[520px]" />
                </TabsContent>
                {built.sms && <TabsContent value="sms"><div className="rounded-lg border border-border/60 bg-reef/20 p-4 text-sm whitespace-pre-wrap">{built.sms}</div></TabsContent>}
                {built.vishingScript && <TabsContent value="vishing"><div className="rounded-lg border border-border/60 bg-reef/20 p-4 text-sm whitespace-pre-wrap leading-relaxed">{built.vishingScript}</div></TabsContent>}
              </Tabs>
            </div>

            <div className="space-y-4">
              <Card className="border-glow/30 bg-glow/5">
                <CardContent className="p-5 space-y-4">
                  <SectionTitle>{t("ai.builder.completeTitle")}</SectionTitle>
                  <div className="space-y-2 text-sm">
                    <div className="font-semibold flex items-center gap-1.5"><Users className="w-4 h-4 text-primary" aria-hidden />{t("ai.builder.targets")}</div>
                    <label className="flex items-start gap-2"><input type="radio" className="mt-1" checked={targetMode === "top_risk"} onChange={() => setTargetMode("top_risk")} /><span>{t("ai.builder.targetTop", { n: fmtNumber(topRiskCount || enrolledCount, locale) })}<span className="block text-xs text-muted-foreground">{t("ai.builder.targetTopHint")}</span></span></label>
                    <label className="flex items-start gap-2"><input type="radio" className="mt-1" checked={targetMode === "all_enrolled"} onChange={() => setTargetMode("all_enrolled")} /><span>{t("ai.builder.targetAll", { n: fmtNumber(enrolledCount, locale) })}</span></label>
                    <p className="text-xs text-muted-foreground">{t("ai.builder.consentNote")}</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ai-sched" className="text-xs flex items-center gap-1.5"><CalendarClock className="w-3.5 h-3.5" aria-hidden />{t("ai.builder.schedule")}</Label>
                    <Input id="ai-sched" type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
                  </div>
                  <div className="grid gap-2">
                    <Button onClick={() => onCreate(true)} disabled={create.isPending || !enrolledCount}>
                      <Rocket className="w-4 h-4 mr-2" aria-hidden />{t("ai.builder.launchNow")}
                    </Button>
                    <Button variant="outline" onClick={() => onCreate(false)} disabled={create.isPending || !enrolledCount}>
                      <CalendarClock className="w-4 h-4 mr-2" aria-hidden />{scheduledAt ? t("ai.builder.scheduleBtn") : t("ai.builder.createDraft")}
                    </Button>
                    <Button variant="ghost" onClick={onSaveTemplate} disabled={create.isPending}>
                      <Save className="w-4 h-4 mr-2" aria-hidden />{t("ai.builder.saveTemplate")}
                    </Button>
                  </div>
                  {!enrolledCount && <p className="text-xs text-amber-glow">{t("ai.builder.noEnrolled")}</p>}
                  {autopilotOn && <p className="text-xs text-muted-foreground">{t("ai.builder.autopilotHint")}</p>}
                </CardContent>
              </Card>
              <div className="text-[11px] text-muted-foreground">{t("ai.builder.meta", { provider: built.meta.provider, model: built.meta.model })}</div>
            </div>
          </div>
        )}

        <Card className="border-border/60">
          <CardContent className="p-5">
            <SectionTitle>{t("ai.builder.recent")}</SectionTitle>
            <AuditFeed items={audit} loading={auditLoading} limit={10} />
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
