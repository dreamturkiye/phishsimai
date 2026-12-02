import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { useLocation } from "wouter";
import { useState } from "react";
import { toast } from "sonner";
import {
  Plus, Mail, Search, Calendar, ChevronRight, Trash2,
  FileText, Users, CheckCircle2, Circle, ArrowLeft, ArrowRight
} from "lucide-react";
import { useT, useLocale } from "@/i18n";

const statusConfig: Record<string, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-kelp/15 text-kelp border-kelp/30" },
  scheduled: { label: "Scheduled", className: "bg-sky-glow/15 text-sky-glow border-sky-glow/30" },
  active: { label: "Active", className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  completed: { label: "Completed", className: "bg-glow/15 text-glow border-glow/30" },
  paused: { label: "Paused", className: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
};

const ATTACK_LABELS: Record<string, string> = {
  link_click: "Link Click",
  attachment: "Attachment",
  vishing: "Vishing",
  smishing: "Smishing",
  pretexting: "Pretexting",
};

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  medium: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  hard: "bg-red-500/15 text-red-400 border-red-500/30",
};

// PS-LOGINPAGE-TEMPLATES-01: brand skins for the simulated login page a target sees after
// clicking, when Simulate Credential Capture is on. Keep in sync with
// server/email/loginPageTemplates.ts LOGIN_PAGE_TEMPLATE_META.
const LOGIN_PAGE_TEMPLATES: { value: string; label: string; description: string }[] = [
  { value: "microsoft365", label: "Microsoft 365", description: "Classic Microsoft sign-in page." },
  { value: "google_workspace", label: "Google Workspace", description: "Google Account sign-in page." },
  { value: "okta", label: "Okta SSO", description: "Okta single sign-on portal." },
  { value: "generic_it", label: "Generic IT Portal", description: "Unbranded internal login portal." },
];

const STEPS = ["Basics", "Template", "Targets"];

type WizardForm = {
  name: string;
  language: string;
  senderName: string;
  senderEmail: string;
  templateId: number | null;
  selectedTargetIds: number[];
  templateSearch: string;
  targetSearch: string;
  captureCredentials: boolean;
  loginPageBrand: string;
  campaignType: "email" | "usb_drop";
};

const DEFAULT_FORM: WizardForm = {
  name: "",
  language: "en",
  senderName: "",
  senderEmail: "",
  templateId: null,
  selectedTargetIds: [],
  templateSearch: "",
  targetSearch: "",
  captureCredentials: false,
  loginPageBrand: "microsoft365",
  campaignType: "email",
};

export default function Campaigns() {
  const t = useT();
  const { locale } = useLocale();
  const attackLabel = (a: string) => t("cp.attack." + a);
  const diffLabel = (d: string) => t("cp.diff." + d);
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<WizardForm>(DEFAULT_FORM);

  const { data: orgsData } = trpc.orgs.myOrgs.useQuery(undefined, { enabled: isAuthenticated });
  const { orgId } = useActiveOrg();

  const { data: campaigns, refetch } = trpc.campaigns.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const { data: templates = [] } = trpc.templates.list.useQuery({ orgId: orgId! }, { enabled: !!orgId && showCreate });
  const { data: targets = [] } = trpc.targets.list.useQuery({ orgId: orgId! }, { enabled: !!orgId && showCreate });

  const createMutation = trpc.campaigns.create.useMutation({
    onSuccess: (data) => {
      toast.success(t("cp.created"));
      setShowCreate(false);
      setForm(DEFAULT_FORM);
      setStep(0);
      refetch();
      navigate(`/campaigns/${data.id}`);
    },
    // PS-GATE-01 soft block: the wizard was fully usable (template picker + target list) — at the
    // cap we don't dead-end with an error, we route the built-up intent straight to upgrade.
    onError: (e) => {
      if (e.message.startsWith("upgrade_required")) {
        toast.error(t("cp.upgradeTitle"), {
          description: e.message.split("—")[1]?.trim() ?? t("cp.upgradeFallback"),
          action: { label: t("cp.upgrade"), onClick: () => navigate("/settings?tab=billing") },
          duration: 9000,
        });
      } else {
        toast.error(e.message);
      }
    },
  });

  const deleteMutation = trpc.campaigns.delete.useMutation({
    onSuccess: () => { toast.success(t("cp.deleted")); refetch(); },
    onError: (e) => toast.error(e.message),
  });

  const filtered = (campaigns ?? []).filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredTemplates = templates.filter(t =>
    t.name.toLowerCase().includes(form.templateSearch.toLowerCase()) ||
    t.subject.toLowerCase().includes(form.templateSearch.toLowerCase())
  );

  const filteredTargets = targets.filter(t =>
    `${t.firstName} ${t.lastName} ${t.email}`.toLowerCase().includes(form.targetSearch.toLowerCase())
  );

  function openWizard() {
    setForm(DEFAULT_FORM);
    setStep(0);
    setShowCreate(true);
  }

  function handleCreate() {
    createMutation.mutate({
      orgId: orgId!,
      name: form.name,
      language: form.language as "en" | "es" | "tr",
      senderName: form.senderName || undefined,
      senderEmail: form.senderEmail || undefined,
      templateId: form.templateId ?? undefined,
      targetIds: form.selectedTargetIds,
      captureCredentials: form.captureCredentials,
      loginPageBrand: form.loginPageBrand as "microsoft365" | "google_workspace" | "okta" | "generic_it",
      campaignType: form.campaignType,
    });
  }

  function toggleTarget(id: number) {
    setForm(f => ({
      ...f,
      selectedTargetIds: f.selectedTargetIds.includes(id)
        ? f.selectedTargetIds.filter(x => x !== id)
        : [...f.selectedTargetIds, id],
    }));
  }

  const canProceedStep0 = form.name.trim().length > 0;
  // PS-CAMPAIGN-GATE-01: a campaign needs a template (or it can't send) and at least one target
  // (or there's no one to send to). Mirror the server gate in the UI so the dead end is visible
  // before submit, not a rejection after. The "No template (custom)" wizard option resolves to
  // templateId null, which is exactly what this blocks.
  const missingToCreate = [
    // PS-USB-DROP-01: a USB-drop campaign has no email template, so the template requirement
    // applies only to email campaigns.
    form.campaignType !== "usb_drop" && !form.templateId ? t("cp.needTemplate") : null,
    form.selectedTargetIds.length === 0 ? t("cp.needTarget") : null,
  ].filter(Boolean) as string[];
  const canCreate = missingToCreate.length === 0;

  return (
    <AppLayout
      title={t("cp.title")}
      actions={
        <Button size="sm" onClick={openWizard}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          {t("cp.newCampaign")}
        </Button>
      }
    >
      <div className="space-y-4">
        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t("cp.searchCampaigns")}
            className="pl-9 h-9 bg-card border-border/60"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* Campaign list */}
        {filtered.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <Mail className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">{t("cp.noCampaignsTitle")}</h3>
              <p className="text-sm text-muted-foreground mb-1">{t("cp.firstValue")}</p>
              <p className="text-sm text-muted-foreground mb-4">{t("cp.firstValueSteps")}</p>
              <Button onClick={openWizard}>
                <Plus className="w-4 h-4 mr-2" />
                {t("cp.createCampaign")}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {filtered.map((c) => {
              const sc = statusConfig[c.status] ?? statusConfig.draft;
              return (
                <div
                  key={c.id}
                  className="flex items-center gap-4 p-4 rounded-xl border border-border/60 bg-card hover:border-primary/30 transition-all cursor-pointer group"
                  onClick={() => navigate(`/campaigns/${c.id}`)}
                >
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{c.name}</div>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                      <span className="uppercase font-medium">{c.language}</span>
                    </div>
                  </div>
                  <Badge variant="outline" className={`text-xs border ${sc.className}`}>
                    {t("status." + c.status)}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-7 h-7 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(t("cp.confirmDelete"))) deleteMutation.mutate({ orgId: orgId!, campaignId: c.id });
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                  <ChevronRight className="w-4 h-4 text-muted-foreground/50 flex-shrink-0" />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── Multi-step Create Wizard ─────────────────────────────────────────── */}
      <Dialog open={showCreate} onOpenChange={(open) => { if (!open) { setShowCreate(false); setStep(0); setForm(DEFAULT_FORM); } }}>
        <DialogContent className="sm:max-w-2xl bg-card border-border/60 max-h-[90vh] flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle>{t("cp.wizardTitle")}</DialogTitle>
            {/* Step indicators */}
            <div className="flex items-center gap-2 pt-3">
              {[t("cp.stepBasics"), t("cp.stepTemplate"), t("cp.stepTargets")].map((label, i) => (
                <div key={label} className="flex items-center gap-2">
                  <div className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${i === step ? "text-primary" : i < step ? "text-emerald-400" : "text-muted-foreground"}`}>
                    {i < step
                      ? <CheckCircle2 className="w-4 h-4" />
                      : i === step
                        ? <div className="w-4 h-4 rounded-full border-2 border-primary bg-primary/20 flex items-center justify-center"><div className="w-1.5 h-1.5 rounded-full bg-primary" /></div>
                        : <Circle className="w-4 h-4" />
                    }
                    {label}
                  </div>
                  {i < STEPS.length - 1 && <div className={`h-px w-8 ${i < step ? "bg-emerald-400/50" : "bg-border"}`} />}
                </div>
              ))}
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto py-4 min-h-0">
            {/* ── Step 0: Basics ── */}
            {step === 0 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("cp.typeLabel")}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {([["email", t("cp.typeEmail"), t("cp.typeEmailDesc")], ["usb_drop", t("cp.typeUsb"), t("cp.typeUsbDesc")]] as const).map(([val, label, desc]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setForm(f => ({ ...f, campaignType: val, ...(val === "usb_drop" ? { templateId: null, captureCredentials: false } : {}) }))}
                        className={`text-left p-3 rounded-lg border transition-all ${form.campaignType === val ? "border-primary bg-primary/5" : "border-border/60 hover:border-border"}`}
                      >
                        <div className="font-medium text-sm">{label}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("cp.name")}</Label>
                  <Input
                    placeholder={t("cp.namePh")}
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    className="bg-background border-border/60"
                    autoFocus
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("cp.language")}</Label>
                  <Select value={form.language} onValueChange={v => setForm(f => ({ ...f, language: v }))}>
                    <SelectTrigger className="bg-background border-border/60">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">{t("cp.langEn")}</SelectItem>
                      <SelectItem value="es">{t("cp.langEs")}</SelectItem>
                      <SelectItem value="tr">{t("cp.langTr")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">{t("cp.senderName")}</Label>
                    <Input
                      placeholder={t("cp.senderNamePh")}
                      value={form.senderName}
                      onChange={e => setForm(f => ({ ...f, senderName: e.target.value }))}
                      className="bg-background border-border/60"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">{t("cp.senderEmail")}</Label>
                    <Input
                      placeholder={t("cp.senderEmailPh")}
                      value={form.senderEmail}
                      onChange={e => setForm(f => ({ ...f, senderEmail: e.target.value }))}
                      className="bg-background border-border/60"
                    />
                  </div>
                </div>
                <div className="flex items-start justify-between gap-4 rounded-md border border-border/60 p-3">
                  <div className="flex-1">
                    <div className="font-medium text-sm">{t("cp.credCapture")}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{t("cp.credCaptureDesc")}</div>
                  </div>
                  <Switch
                    checked={form.captureCredentials}
                    onCheckedChange={v => setForm(f => ({ ...f, captureCredentials: v }))}
                  />
                </div>
                {form.captureCredentials && (
                  <div className="space-y-1.5">
                    <Label className="text-xs">{t("cp.loginPageTemplate")}</Label>
                    <Select value={form.loginPageBrand} onValueChange={v => setForm(f => ({ ...f, loginPageBrand: v }))}>
                      <SelectTrigger className="bg-background border-border/60">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LOGIN_PAGE_TEMPLATES.map(lt => (
                          <SelectItem key={lt.value} value={lt.value}>{lt.value === "generic_it" ? t("cp.genericIt") : lt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      {t("cp.loginDesc." + form.loginPageBrand)}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ── Step 1: Template ── */}
            {step === 1 && (
              <div className="space-y-3">
                {form.campaignType === "usb_drop" && (
                  <p className="text-xs text-muted-foreground rounded-md border border-border/60 p-3">{t("cp.usbNoTemplate")}</p>
                )}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input
                    placeholder={t("cp.searchTemplates")}
                    value={form.templateSearch}
                    onChange={e => setForm(f => ({ ...f, templateSearch: e.target.value }))}
                    className="pl-9 h-8 text-sm bg-background border-border/60"
                  />
                </div>
                {/* Skip option */}
                <div
                  onClick={() => setForm(f => ({ ...f, templateId: null }))}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${form.templateId === null ? "border-primary bg-primary/5" : "border-border/60 hover:border-border"}`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${form.templateId === null ? "border-primary" : "border-muted-foreground/40"}`}>
                    {form.templateId === null && <div className="w-2 h-2 rounded-full bg-primary" />}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{t("cp.noTemplate")}</div>
                    <div className="text-xs text-muted-foreground">{t("cp.noTemplateDesc")}</div>
                  </div>
                </div>
                {filteredTemplates.length === 0 && form.templateSearch ? (
                  <p className="text-sm text-muted-foreground text-center py-6">{t("cp.noTemplatesMatch")}</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {filteredTemplates.map(t => (
                      <div
                        key={t.id}
                        onClick={() => setForm(f => ({ ...f, templateId: t.id }))}
                        className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${form.templateId === t.id ? "border-primary bg-primary/5" : "border-border/60 hover:border-border"}`}
                      >
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${form.templateId === t.id ? "border-primary" : "border-muted-foreground/40"}`}>
                          {form.templateId === t.id && <div className="w-2 h-2 rounded-full bg-primary" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium truncate">{t.name}</span>
                            <Badge variant="outline" className={`text-xs border capitalize ${DIFFICULTY_COLORS[t.difficulty] ?? ""}`}>{diffLabel(t.difficulty)}</Badge>
                            <Badge variant="outline" className="text-xs border border-border/60 text-muted-foreground">{attackLabel(t.attackType)}</Badge>
                          </div>
                          <div className="text-xs text-muted-foreground truncate mt-0.5">{t.subject}</div>
                          {t.brandName && <div className="text-xs text-muted-foreground/60 mt-0.5">{t.brandName}</div>}
                        </div>
                        <FileText className="w-4 h-4 text-muted-foreground/40 flex-shrink-0 mt-0.5" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Step 2: Targets ── */}
            {step === 2 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    {t("cp.selectTargets")}
                  </p>
                  {form.selectedTargetIds.length > 0 && (
                    <Badge variant="outline" className="text-xs border border-primary/40 text-primary bg-primary/5">
                      {t("cp.selectedN", { n: form.selectedTargetIds.length })}
                    </Badge>
                  )}
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input
                    placeholder={t("cp.searchTargets")}
                    value={form.targetSearch}
                    onChange={e => setForm(f => ({ ...f, targetSearch: e.target.value }))}
                    className="pl-9 h-8 text-sm bg-background border-border/60"
                  />
                </div>
                {targets.length === 0 ? (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    <Users className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
                    {t("cp.noTargetsYet")}
                  </div>
                ) : filteredTargets.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">{t("cp.noTargetsMatch")}</p>
                ) : (
                  <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                    {/* Select all */}
                    <div
                      className="flex items-center gap-3 p-2.5 rounded-lg border border-border/40 bg-secondary/30 cursor-pointer hover:bg-secondary/50"
                      onClick={() => {
                        const allIds = filteredTargets.map(t => t.id);
                        const allSelected = allIds.every(id => form.selectedTargetIds.includes(id));
                        setForm(f => ({
                          ...f,
                          selectedTargetIds: allSelected
                            ? f.selectedTargetIds.filter(id => !allIds.includes(id))
                            : Array.from(new Set([...f.selectedTargetIds, ...allIds])),
                        }));
                      }}
                    >
                      <Checkbox
                        checked={filteredTargets.length > 0 && filteredTargets.every(t => form.selectedTargetIds.includes(t.id))}
                        className="pointer-events-none"
                      />
                      <span className="text-xs font-medium text-muted-foreground">{t("cp.selectAll", { n: filteredTargets.length })}</span>
                    </div>
                    {filteredTargets.map(t => (
                      <div
                        key={t.id}
                        onClick={() => toggleTarget(t.id)}
                        className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-all ${form.selectedTargetIds.includes(t.id) ? "border-primary/40 bg-primary/5" : "border-border/60 hover:border-border"}`}
                      >
                        <Checkbox
                          checked={form.selectedTargetIds.includes(t.id)}
                          className="pointer-events-none"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium">{t.firstName} {t.lastName}</div>
                          <div className="text-xs text-muted-foreground">{t.email}</div>
                        </div>
                        {t.title && <span className="text-xs text-muted-foreground/60 truncate max-w-24">{t.title}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-border/50 flex-shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => step === 0 ? (setShowCreate(false), setForm(DEFAULT_FORM)) : setStep(s => s - 1)}
            >
              {step === 0 ? t("common.cancel") : <><ArrowLeft className="w-3.5 h-3.5 mr-1.5" />{t("cp.back")}</>}
            </Button>
            <div className="flex items-center gap-1">
              {STEPS.map((_, i) => (
                <div key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === step ? "bg-primary" : i < step ? "bg-emerald-400" : "bg-border"}`} />
              ))}
            </div>
            {step < STEPS.length - 1 ? (
              <Button
                size="sm"
                disabled={step === 0 && !canProceedStep0}
                onClick={() => setStep(s => s + 1)}
              >
                {t("cp.next")}
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            ) : (
              <div className="flex items-center gap-3">
                {!canCreate && (
                  <span className="text-xs text-amber-400/90">{t("cp.addToLaunch", { list: missingToCreate.join(locale === "tr" ? " ve " : " and ") })}</span>
                )}
                <Button
                  size="sm"
                  disabled={createMutation.isPending || !canCreate}
                  onClick={handleCreate}
                >
                  {createMutation.isPending ? t("cp.creating") : t("cp.createCampaign")}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
