import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Building2, Users, Shield, Plus, Settings, Activity,
  CheckCircle2, AlertCircle, Clock, ExternalLink, Palette,
  Globe, Mail, Phone, BarChart3, ChevronRight, Zap,
  FileText, Send, Trash2, Eye, Code
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { useT } from "@/i18n";
import PsaIntegrations from "@/components/PsaIntegrations";
// PS-RETAIL-01: MSSP plan data is GATED — it renders here (authenticated area) only, never on a
// public page. Public pricing is retail per-seat (client/src/content/homeCopy.tsx).
import { MSSP_PLANS, MSSP_PRICING_NOTE } from "@/content/msspPlans";

// ─── Registration Form ────────────────────────────────────────────────────────
const registerSchema = z.object({
  companyName: z.string().min(2, "Company name required"),  // i18n: msp.vCompany (validated client-side labels below)
  contactEmail: z.string().email("Valid email required"),
  contactPhone: z.string().optional(),
  website: z.string().optional(),
});
type RegisterForm = z.infer<typeof registerSchema>;

// ─── Provision Form ───────────────────────────────────────────────────────────
const provisionSchema = z.object({
  orgName: z.string().min(2, "Organization name required"),
  orgSlug: z.string().min(2).regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, hyphens only"),
  adminEmail: z.string().email("Valid admin email required"),
  plan: z.enum(["starter", "professional", "enterprise"]),
  notes: z.string().optional(),
});
type ProvisionForm = z.infer<typeof provisionSchema>;

// ─── Branding Form ────────────────────────────────────────────────────────────
const brandingSchema = z.object({
  brandName: z.string().optional(),
  brandLogoUrl: z.string().optional(),
  brandPrimaryColor: z.string().optional(),
  brandSupportEmail: z.string().email().optional().or(z.literal("")),
  brandCustomDomain: z.string().optional(),
});
type BrandingForm = z.infer<typeof brandingSchema>;

// PS-MSP-WL-01: per-client white-label brand (overrides the MSP-level brand for ONE client).
const clientBrandSchema = z.object({
  brandName: z.string().optional(),
  brandLogoUrl: z.string().optional(),
  brandPrimaryColor: z.string().optional(),
});
type ClientBrandForm = z.infer<typeof clientBrandSchema>;

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const t = useT();
  const map: Record<string, { label: string; className: string }> = {
    active: { label: t("msp.st.active"), className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
    suspended: { label: t("msp.st.suspended"), className: "bg-red-500/15 text-red-400 border-red-500/30" },
    pending: { label: t("msp.st.pending"), className: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
    trial: { label: t("msp.st.trial"), className: "bg-sky-glow/15 text-sky-glow border-sky-glow/30" },
  };
  const s = map[status] ?? { label: status, className: "bg-secondary text-muted-foreground border-border" };
  return <Badge variant="outline" className={`text-xs border ${s.className}`}>{s.label}</Badge>;
}

// ─── Plan badge ───────────────────────────────────────────────────────────────
function PlanBadge({ plan }: { plan: string }) {
  const map: Record<string, string> = {
    starter: "bg-secondary text-muted-foreground border-border",
    professional: "bg-glow/15 text-glow border-glow/30",
    enterprise: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  };
  const t = useT();
  return (
    <Badge variant="outline" className={`text-xs border capitalize ${map[plan] ?? ""}`}>{t("msp.plan." + plan)}</Badge>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function MspPortal() {
  const t = useT();
  const { user, isAuthenticated, loading } = useAuth();
  const [provisionOpen, setProvisionOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  const { data: tenant, refetch: refetchTenant } = trpc.msp.getMyTenant.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const { data: customers = [], refetch: refetchCustomers } = trpc.msp.listCustomers.useQuery(undefined, {
    enabled: !!tenant,
  });
  const { data: activityLog = [] } = trpc.msp.getActivityLog.useQuery(undefined, {
    enabled: !!tenant,
  });
  // PS-MSP-WL-01: cross-client roll-up (top-line totals + per-client risk) for the Overview tab.
  const { data: rollupAgg } = trpc.msp.getAggregateAnalytics.useQuery(undefined, { enabled: !!tenant });
  const { data: clientRollup = [] } = trpc.msp.getClientRollup.useQuery(undefined, { enabled: !!tenant });

  const registerMutation = trpc.msp.register.useMutation({
    onSuccess: () => { toast.success(t("msp.registered")); refetchTenant(); },
    onError: (e) => toast.error(e.message),
  });
  const provisionMutation = trpc.msp.provisionCustomer.useMutation({
    onSuccess: (data) => {
      // PS-TRIAL-UNBLOCK-01: provisioning now e-mails the client admin an invite.
      if (data.inviteSent) toast.success(t("msp.provisionedInvited", { email: data.adminEmail }));
      else toast.warning(t("msp.provisionedInviteFailed", { email: data.adminEmail }));
      setProvisionOpen(false); refetchCustomers();
    },
    onError: (e) => toast.error(e.message),
  });
  const updateBrandingMutation = trpc.msp.updateBranding.useMutation({
    onSuccess: () => { toast.success(t("msp.brandingUpdated")); refetchTenant(); },
    onError: (e) => toast.error(e.message),
  });
  const rollupQuery = trpc.useUtils().msp.getClientRollup;
  const updateStatusMutation = trpc.msp.updateCustomerStatus.useMutation({
    onSuccess: () => { toast.success(t("msp.statusUpdated")); refetchCustomers(); rollupQuery.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const updateClientBrandingMutation = trpc.msp.updateCustomerBranding.useMutation({
    onSuccess: () => { toast.success(t("msp.clientBrandingSaved")); refetchCustomers(); rollupQuery.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  // BUG-02 FIX: impersonation stores org context in localStorage then navigates to dashboard
  const [, navigate] = useLocation();
  const impersonateMutation = trpc.msp.impersonateCustomer.useMutation({
    onSuccess: (data) => {
      // PS-MSP-WL-01: carry the client's brand so the app shell wears its identity while managed.
      localStorage.setItem("msp_managed_org", JSON.stringify({
        orgId: data.orgId, orgName: data.orgName,
        brandName: data.brandName, brandLogoUrl: data.brandLogoUrl, brandPrimaryColor: data.brandPrimaryColor,
      }));
      toast.success(t("msp.nowManaging", { name: data.orgName }));
      navigate("/dashboard");
    },
    onError: (e) => toast.error(e.message),
  });

  const registerForm = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });
  const provisionForm = useForm<ProvisionForm>({
    resolver: zodResolver(provisionSchema),
    defaultValues: { plan: "starter" },
  });
  const brandingForm = useForm<BrandingForm>({
    resolver: zodResolver(brandingSchema),
    defaultValues: {
      brandName: tenant?.brandName ?? "",
      brandLogoUrl: tenant?.brandLogoUrl ?? "",
      brandPrimaryColor: tenant?.brandPrimaryColor ?? "#8FB8FF",
      brandSupportEmail: tenant?.brandSupportEmail ?? "",
      brandCustomDomain: tenant?.brandCustomDomain ?? "",
    },
  });

  // ── Not authenticated ──────────────────────────────────────────────────────
  if (!loading && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <div className="w-16 h-16 rounded-2xl bg-glow/10 border border-glow/20 flex items-center justify-center mx-auto mb-6">
            <Building2 className="w-8 h-8 text-glow" />
          </div>
          <h1 className="text-2xl font-bold mb-3">{t("msp.portal")}</h1>
          <p className="text-muted-foreground mb-6">{t("msp.signInDesc")}</p>
          <Button onClick={() => window.location.href = getLoginUrl()}>{t("msp.signInBtn")}</Button>
        </div>
      </div>
    );
  }

  // ── Registration flow ──────────────────────────────────────────────────────
  if (!loading && !tenant) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-lg">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-glow/10 border border-glow/20 flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8 text-glow" />
            </div>
            <h1 className="text-3xl font-bold mb-2">{t("msp.becomePartner")}</h1>
            <p className="text-muted-foreground">{t("msp.becomeDesc")}</p>
          </div>

          {/* Benefits */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            {[
              { icon: Users, label: t("msp.benefitCustomers"), color: "text-glow", bg: "bg-glow/10" },
              { icon: Palette, label: t("msp.benefitBranding"), color: "text-sky-glow", bg: "bg-sky-glow/10" },
              { icon: BarChart3, label: t("msp.benefitReporting"), color: "text-emerald-400", bg: "bg-emerald-500/10" },
            ].map(({ icon: Icon, label, color, bg }) => (
              <div key={label} className="text-center p-4 rounded-xl border border-border/60 bg-card">
                <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center mx-auto mb-2`}>
                  <Icon className={`w-4 h-4 ${color}`} />
                </div>
                <p className="text-xs text-muted-foreground leading-tight">{label}</p>
              </div>
            ))}
          </div>

          {/* PS-RETAIL-01: partner / MSSP pricing — visible only here, AFTER sign-in. */}
          <div className="mb-8">
            <div className="text-center mb-4">
              <h2 className="text-xl font-bold">{t("msp.pricingTitle")}</h2>
              <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">{MSSP_PRICING_NOTE}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MSSP_PLANS.map((plan) => (
                <div key={plan.name} className={"rounded-xl border p-5 relative " + (plan.highlight ? "border-glow/50 bg-glow/5" : "border-border/60 bg-card")}>
                  {plan.badge && (
                    <Badge className="absolute -top-2.5 left-4 bg-lure text-white text-[10px] px-2">{plan.badge}</Badge>
                  )}
                  <div className="font-bold text-sm">{plan.name}</div>
                  <div className="flex items-baseline gap-1 mt-1 mb-1">
                    <span className="text-2xl font-black">{plan.price}</span>
                    <span className="text-muted-foreground text-xs">{plan.period}</span>
                    <span className="text-xs text-glow font-semibold ml-1">{plan.perUser}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">{plan.description}</p>
                  <ul className="space-y-1.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-1.5 text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span className="text-muted-foreground">{f}</span>
                      </li>
                    ))}
                  </ul>
                  {plan.contactSales && (
                    <a href="mailto:sales@phishsimai.com?subject=Partner%20Enterprise%20Inquiry" className="inline-block mt-3 text-xs text-glow hover:underline">{t("msp.contactSales")}</a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-lg">{t("msp.registerTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={registerForm.handleSubmit((d) => registerMutation.mutate(d))} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>{t("msp.companyName")}</Label>
                  <Input placeholder={t("msp.companyPh")} {...registerForm.register("companyName")} />
                  {registerForm.formState.errors.companyName && (
                    <p className="text-xs text-red-400">{t("msp.vCompany")}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>{t("msp.contactEmail")}</Label>
                  <Input type="email" placeholder={t("msp.contactEmailPh")} {...registerForm.register("contactEmail")} />
                  {registerForm.formState.errors.contactEmail && (
                    <p className="text-xs text-red-400">{t("msp.vEmail")}</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>{t("msp.phone")}</Label>
                    <Input placeholder={t("msp.phonePh")} {...registerForm.register("contactPhone")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("msp.website")}</Label>
                    <Input placeholder={t("msp.websitePh")} {...registerForm.register("website")} />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={registerMutation.isPending}>
                  {registerMutation.isPending ? t("msp.registering") : t("msp.registerBtn")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // ── MSP Dashboard ──────────────────────────────────────────────────────────
  const activeCustomers = customers.filter(c => c.customer.status === "active").length;
  const suspendedCustomers = customers.filter(c => c.customer.status === "suspended").length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-glow/20 border border-glow/30 flex items-center justify-center">
              <Building2 className="w-4 h-4 text-glow" />
            </div>
            <div>
              <div className="font-bold text-sm leading-tight">{tenant?.brandName ?? tenant?.companyName ?? t("msp.portalFallback")}</div>
              <div className="text-xs text-muted-foreground">{t("msp.partnerSub")}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={tenant?.status ?? "trial"} />
            <Button variant="outline" size="sm" onClick={() => window.location.href = "/dashboard"}>
              <ExternalLink className="w-3 h-3 mr-1.5" />
              {t("msp.myDashboard")}
            </Button>
          </div>
        </div>
      </header>

      <div className="container py-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: t("msp.kpiTotal"), value: customers.length, icon: Users, color: "text-glow", bg: "bg-glow/10" },
            { label: t("msp.kpiActive"), value: activeCustomers, icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-500/10" },
            { label: t("msp.kpiSuspended"), value: suspendedCustomers, icon: AlertCircle, color: "text-red-400", bg: "bg-red-500/10" },
            { label: t("msp.kpiLimit"), value: `${customers.length} / ${tenant?.maxCustomers ?? 10}`, icon: Shield, color: "text-amber-400", bg: "bg-amber-500/10" },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}>
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                </div>
                <div className="text-2xl font-bold mb-0.5">{value}</div>
                <div className="text-xs text-muted-foreground">{label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex items-center justify-between mb-4">
            <TabsList className="bg-secondary/50">
              <TabsTrigger value="overview">{t("msp.tabOverview")}</TabsTrigger>
              <TabsTrigger value="customers">{t("msp.tabCustomers")}</TabsTrigger>
              <TabsTrigger value="templates">{t("msp.tabTemplates")}</TabsTrigger>
              <TabsTrigger value="branding">{t("msp.tabBranding")}</TabsTrigger>
              <TabsTrigger value="integrations">{t("msp.tabIntegrations")}</TabsTrigger>
              <TabsTrigger value="activity">{t("msp.tabActivity")}</TabsTrigger>
            </TabsList>
            {activeTab === "customers" && (
              <Dialog open={provisionOpen} onOpenChange={setProvisionOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                    {t("msp.provisionCustomer")}
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>{t("msp.provisionTitle")}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={provisionForm.handleSubmit((d) => provisionMutation.mutate(d))} className="space-y-4 mt-2">
                    <div className="space-y-1.5">
                      <Label>{t("msp.orgName")}</Label>
                      <Input placeholder={t("msp.orgNamePh")} {...provisionForm.register("orgName")} />
                      {provisionForm.formState.errors.orgName && (
                        <p className="text-xs text-red-400">{t("msp.vOrgName")}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("msp.urlSlug")} <span className="text-muted-foreground text-xs">{t("msp.urlSlugHint")}</span></Label>
                      <Input placeholder={t("msp.orgSlugPh")} {...provisionForm.register("orgSlug")} />
                      {provisionForm.formState.errors.orgSlug && (
                        <p className="text-xs text-red-400">{t("msp.vSlug")}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("msp.adminEmail")}</Label>
                      <Input type="email" placeholder={t("msp.adminEmailPh")} {...provisionForm.register("adminEmail")} />
                      {provisionForm.formState.errors.adminEmail && (
                        <p className="text-xs text-red-400">{t("msp.vAdminEmail")}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("msp.plan")}</Label>
                      <Select
                        defaultValue="starter"
                        onValueChange={(v) => provisionForm.setValue("plan", v as "starter" | "professional" | "enterprise")}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="starter">{t("msp.planStarter")}</SelectItem>
                          <SelectItem value="professional">{t("msp.planProfessional")}</SelectItem>
                          <SelectItem value="enterprise">{t("msp.planEnterprise")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("msp.notes")}</Label>
                      <Textarea placeholder={t("msp.notesPh")} rows={2} {...provisionForm.register("notes")} />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button type="button" variant="outline" className="flex-1" onClick={() => setProvisionOpen(false)}>{t("common.cancel")}</Button>
                      <Button type="submit" className="flex-1" disabled={provisionMutation.isPending}>
                        {provisionMutation.isPending ? t("msp.provisioning") : t("msp.provisionCustomer")}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>

          {/* ─── Overview roll-up Tab (PS-MSP-WL-01) ─── */}
          <TabsContent value="overview">
            {customers.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-border/60 rounded-xl">
                <BarChart3 className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-2">{t("msp.overviewEmptyTitle")}</h3>
                <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">{t("msp.overviewEmptyDesc")}</p>
                <Button size="sm" onClick={() => setProvisionOpen(true)}>
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  {t("msp.provisionFirst")}
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Roll-up stat row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: t("msp.roTotalCampaigns"), value: rollupAgg?.totalCampaigns ?? 0, icon: Send, color: "text-glow", bg: "bg-glow/10" },
                    { label: t("msp.roAvgClick"), value: `${rollupAgg?.avgClickRate ?? 0}%`, icon: Activity, color: "text-amber-400", bg: "bg-amber-500/10" },
                    { label: t("msp.roAtRisk"), value: rollupAgg?.atRiskOrgs ?? 0, icon: AlertCircle, color: "text-red-400", bg: "bg-red-500/10" },
                    { label: t("msp.roOutstandingTraining"), value: clientRollup.reduce((s, c) => s + c.outstandingTraining, 0), icon: Shield, color: "text-sky-glow", bg: "bg-sky-glow/10" },
                  ].map(({ label, value, icon: Icon, color, bg }) => (
                    <Card key={label} className="border-border/60">
                      <CardContent className="p-5">
                        <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center mb-3`}>
                          <Icon className={`w-4 h-4 ${color}`} />
                        </div>
                        <div className="text-2xl font-bold mb-0.5">{value}</div>
                        <div className="text-xs text-muted-foreground">{label}</div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Per-client risk table */}
                <Card className="border-border/60">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-glow" />
                      {t("msp.roClientsTitle")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border/50 text-xs text-muted-foreground text-left">
                            <th className="font-medium px-5 py-2.5">{t("msp.roColClient")}</th>
                            <th className="font-medium px-3 py-2.5">{t("msp.roColStatus")}</th>
                            <th className="font-medium px-3 py-2.5 text-right">{t("msp.roColCampaigns")}</th>
                            <th className="font-medium px-3 py-2.5 text-right">{t("msp.roColClick")}</th>
                            <th className="font-medium px-3 py-2.5 text-right">{t("msp.roColReport")}</th>
                            <th className="font-medium px-3 py-2.5 text-right">{t("msp.roColTraining")}</th>
                            <th className="font-medium px-5 py-2.5 text-right">{t("msp.roColAction")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {clientRollup.map((c) => (
                            <tr key={c.customerOrgId} className="border-b border-border/30 last:border-0 hover:bg-secondary/30">
                              <td className="px-5 py-3">
                                <div className="flex items-center gap-2.5">
                                  {c.brandLogoUrl ? (
                                    <img src={c.brandLogoUrl} alt="" className="w-6 h-6 rounded object-contain flex-shrink-0 bg-white/5" />
                                  ) : (
                                    <div className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold" style={{ background: c.brandPrimaryColor ?? "#6366f1" }}>
                                      {(c.brandName || c.name).charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-medium truncate">{c.name}</div>
                                    {c.brandName && <div className="text-xs text-muted-foreground truncate">{t("msp.roBrandedAs", { brand: c.brandName })}</div>}
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3"><StatusBadge status={c.status} /></td>
                              <td className="px-3 py-3 text-right tabular-nums">{c.campaigns}</td>
                              <td className="px-3 py-3 text-right tabular-nums">
                                <span className={c.atRisk ? "text-red-400 font-semibold" : c.sent === 0 ? "text-muted-foreground" : ""}>
                                  {c.sent === 0 ? "—" : `${c.clickRate}%`}
                                </span>
                              </td>
                              <td className="px-3 py-3 text-right tabular-nums text-emerald-400">{c.sent === 0 ? "—" : `${c.reportRate}%`}</td>
                              <td className="px-3 py-3 text-right tabular-nums">
                                {c.outstandingTraining > 0 ? <span className="text-amber-400">{c.outstandingTraining}</span> : <span className="text-muted-foreground">0</span>}
                              </td>
                              <td className="px-5 py-3 text-right">
                                <Button
                                  size="sm" variant="outline" className="h-7 text-xs"
                                  disabled={impersonateMutation.isPending || c.status !== "active"}
                                  onClick={() => impersonateMutation.mutate({ customerOrgId: c.customerOrgId })}
                                >
                                  <ExternalLink className="w-3 h-3 mr-1" />
                                  {t("msp.manage")}
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* Customers Tab */}
          <TabsContent value="customers">
            {customers.length === 0 ? (
              <div className="text-center py-20 border border-dashed border-border/60 rounded-xl">
                <Users className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-2">{t("msp.noCustomers")}</h3>
                <p className="text-sm text-muted-foreground mb-4">{t("msp.noCustomersDesc")}</p>
                <Button size="sm" onClick={() => setProvisionOpen(true)}>
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  {t("msp.provisionFirst")}
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {customers.map(({ customer, org }) => (
                  <Card key={customer.id} className="border-border/60 hover:border-border transition-colors">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-glow/10 border border-glow/20 flex items-center justify-center flex-shrink-0">
                            <Building2 className="w-5 h-5 text-glow" />
                          </div>
                          <div>
                            <div className="font-semibold text-sm">{org?.name ?? t("msp.unknownOrg")}</div>
                            <div className="text-xs text-muted-foreground">
                              {customer.adminEmail} · /{org?.slug}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <PlanBadge plan={customer.plan} />
                          <StatusBadge status={customer.status} />
                          <Select
                            value={customer.status}
                            onValueChange={(v) => updateStatusMutation.mutate({
                              customerOrgId: customer.id,
                              status: v as "active" | "suspended" | "pending",
                            })}
                          >
                            <SelectTrigger className="h-8 w-28 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">{t("msp.setActive")}</SelectItem>
                              <SelectItem value="suspended">{t("msp.suspend")}</SelectItem>
                              <SelectItem value="pending">{t("msp.setPending")}</SelectItem>
                            </SelectContent>
                          </Select>
                          <ClientBrandingDialog
                            customer={customer}
                            orgName={org?.name ?? t("msp.unknownOrg")}
                            onSave={(d) => updateClientBrandingMutation.mutate({ customerOrgId: customer.id, ...d })}
                            saving={updateClientBrandingMutation.isPending}
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={impersonateMutation.isPending}
                            onClick={() => impersonateMutation.mutate({ customerOrgId: customer.id })}
                          >
                            <ExternalLink className="w-3 h-3 mr-1" />
                            {impersonateMutation.isPending ? t("msp.loading") : t("msp.manage")}
                          </Button>
                        </div>
                      </div>
                      {customer.notes && (
                        <p className="text-xs text-muted-foreground mt-3 pl-14">{customer.notes}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* White Label Branding Tab */}
          <TabsContent value="branding">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Palette className="w-4 h-4 text-glow" />
                    {t("msp.brandIdentity")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={brandingForm.handleSubmit((d) => updateBrandingMutation.mutate(d))} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label>{t("msp.brandName")}</Label>
                      <Input placeholder={t("msp.brandNamePh")} {...brandingForm.register("brandName")} />
                      <p className="text-xs text-muted-foreground">{t("msp.brandNameHint")}</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("msp.brandLogoUrl")}</Label>
                      <Input placeholder={t("msp.brandLogoUrlPh")} {...brandingForm.register("brandLogoUrl")} />
                      <p className="text-xs text-muted-foreground">{t("msp.brandLogoUrlHint")}</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("msp.primaryColor")}</Label>
                      <div className="flex gap-2">
                        <Input type="color" className="w-12 h-9 p-1 cursor-pointer" {...brandingForm.register("brandPrimaryColor")} />
                        <Input placeholder="#8FB8FF" {...brandingForm.register("brandPrimaryColor")} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("msp.supportEmail")}</Label>
                      <Input type="email" placeholder={t("msp.supportEmailPh")} {...brandingForm.register("brandSupportEmail")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("msp.customDomain")}</Label>
                      <Input placeholder={t("msp.customDomainPh")} {...brandingForm.register("brandCustomDomain")} />
                      <p className="text-xs text-muted-foreground">{t("msp.customDomainHint")}</p>
                    </div>
                    <Button type="submit" disabled={updateBrandingMutation.isPending}>
                      {updateBrandingMutation.isPending ? t("msp.loading") : t("msp.saveBranding")}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    {t("msp.wlPreview")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-xl border border-border/60 bg-secondary/30 p-4 space-y-3">
                    <div className="flex items-center gap-2 pb-3 border-b border-border/40">
                      {brandingForm.watch("brandLogoUrl") ? (
                        <img src={brandingForm.watch("brandLogoUrl")} alt="" className="h-6 w-auto max-w-[120px] object-contain" />
                      ) : (
                        <div
                          className="w-6 h-6 rounded flex items-center justify-center"
                          style={{ background: brandingForm.watch("brandPrimaryColor") ?? "#8FB8FF" }}
                        >
                          <Shield className="w-3 h-3 text-white" />
                        </div>
                      )}
                      <span className="font-semibold text-sm">
                        {brandingForm.watch("brandName") || tenant?.companyName || t("msp.yourBrand")}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {[["Dashboard","nav.dashboard"],["Campaigns","nav.campaigns"],["Training","nav.training"],["Compliance","nav.compliance"]].map(([item, key]) => (
                        <div key={item} className="flex items-center gap-2 text-xs text-muted-foreground px-2 py-1.5 rounded hover:bg-secondary/50">
                          <ChevronRight className="w-3 h-3" />
                          {t(key)}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 space-y-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5" />
                      {brandingForm.watch("brandSupportEmail") || "support@yourcompany.com"}
                    </div>
                    <div className="flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5" />
                      {brandingForm.watch("brandCustomDomain") || "phishing.yourcompany.com"}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Activity Log Tab */}
          <TabsContent value="activity">
            {activityLog.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-border/60 rounded-xl">
                <Activity className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">{t("msp.noActivity")}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {activityLog.map((log) => (
                  <div key={log.id} className="flex items-start gap-4 p-4 rounded-xl border border-border/60 bg-card">
                    <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Activity className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-medium capitalize">{log.action.replace(/_/g, " ")}</span>
                        {log.targetOrgId && (
                          <Badge variant="outline" className="text-xs">{t("msp.orgN", { id: log.targetOrgId })}</Badge>
                        )}
                      </div>
                      {log.details && <p className="text-xs text-muted-foreground">{log.details}</p>}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground flex-shrink-0">
                      <Clock className="w-3 h-3" />
                      {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ─── MSP Template Library Tab ─── */}
          <TabsContent value="templates">
            <MspTemplateLibrary customers={customers} />
          </TabsContent>

          {/* ─── PSA Integrations Tab (PS-PSA-01) ─── */}
          <TabsContent value="integrations">
            <PsaIntegrations customers={customers as any} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// ─── Per-client White-Label Branding Dialog (PS-MSP-WL-01) ──────────────────
function ClientBrandingDialog({
  customer, orgName, onSave, saving,
}: {
  customer: { brandName?: string | null; brandLogoUrl?: string | null; brandPrimaryColor?: string | null };
  orgName: string;
  onSave: (d: ClientBrandForm) => void;
  saving: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const form = useForm<ClientBrandForm>({
    resolver: zodResolver(clientBrandSchema),
    defaultValues: {
      brandName: customer.brandName ?? "",
      brandLogoUrl: customer.brandLogoUrl ?? "",
      brandPrimaryColor: customer.brandPrimaryColor ?? "#6366f1",
    },
  });
  const branded = !!(customer.brandName || customer.brandLogoUrl);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" title={t("msp.clientBrandingTitle")}>
          <Palette className="w-3 h-3 mr-1" />
          {branded ? t("msp.clientBrandingEdit") : t("msp.clientBrandingSet")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Palette className="w-4 h-4 text-glow" />{t("msp.clientBrandingTitle")}</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground -mt-1">{t("msp.clientBrandingDesc", { name: orgName })}</p>
        <form onSubmit={form.handleSubmit((d) => { onSave(d); setOpen(false); })} className="space-y-4 mt-1">
          <div className="space-y-1.5">
            <Label>{t("msp.brandName")}</Label>
            <Input placeholder={orgName} {...form.register("brandName")} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("msp.brandLogoUrl")}</Label>
            <Input placeholder={t("msp.brandLogoUrlPh")} {...form.register("brandLogoUrl")} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("msp.primaryColor")}</Label>
            <div className="flex gap-2">
              <Input type="color" className="w-12 h-9 p-1 cursor-pointer" {...form.register("brandPrimaryColor")} />
              <Input placeholder="#6366f1" {...form.register("brandPrimaryColor")} />
            </div>
          </div>
          {/* Live chip preview */}
          <div className="rounded-lg border border-border/60 bg-secondary/30 p-3 flex items-center gap-2">
            {form.watch("brandLogoUrl") ? (
              <img src={form.watch("brandLogoUrl")} alt="" className="h-6 w-auto max-w-[120px] object-contain" />
            ) : (
              <div className="w-6 h-6 rounded flex items-center justify-center text-white text-xs font-bold" style={{ background: form.watch("brandPrimaryColor") || "#6366f1" }}>
                {(form.watch("brandName") || orgName).charAt(0).toUpperCase()}
              </div>
            )}
            <span className="font-semibold text-sm">{form.watch("brandName") || orgName}</span>
          </div>
          <p className="text-xs text-muted-foreground">{t("msp.clientBrandingHint")}</p>
          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button type="submit" className="flex-1" disabled={saving}>{saving ? t("msp.loading") : t("msp.saveBranding")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── MSP Template Library Component ─────────────────────────────────────────
function MspTemplateLibrary({ customers }: { customers: Array<{ org: { id: number; name: string; slug: string; logoUrl: string | null; gamificationEnabled: boolean; trainingEnabled: boolean; createdAt: Date; updatedAt: Date } | null; customer: { status: string } }> }) {
  const tr = useT();
  const [createOpen, setCreateOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<{ name: string; htmlBody: string } | null>(null);
  const [pushingId, setPushingId] = useState<number | null>(null);

  const { data: mspTemplates = [], refetch } = trpc.msp.listMspTemplates.useQuery();

  const createMutation = trpc.msp.createMspTemplate.useMutation({
    onSuccess: () => { toast.success(tr("msp.tplCreated")); setCreateOpen(false); refetch(); createForm.reset(); },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.msp.deleteMspTemplate.useMutation({
    onSuccess: () => { toast.success(tr("msp.tplDeleted")); refetch(); },
    onError: (e) => toast.error(e.message),
  });
  const pushMutation = trpc.msp.pushTemplateToCustomers.useMutation({
    onSuccess: (d) => { toast.success(tr("msp.pushed", { n: d.pushed })); setPushingId(null); },
    onError: (e) => { toast.error(e.message); setPushingId(null); },
  });

  const createSchema = z.object({
    name: z.string().min(1),
    subject: z.string().min(1),
    htmlBody: z.string().min(1),
    attackType: z.enum(["credential_harvest", "link_click", "attachment", "vishing", "smishing", "pretexting"]),
    difficulty: z.enum(["easy", "medium", "hard"]),
    industry: z.string().optional(),
    tags: z.string().optional(),
  });
  const createForm = useForm({ resolver: zodResolver(createSchema), defaultValues: { attackType: "credential_harvest" as const, difficulty: "medium" as const } });
  const [liveHtml, setLiveHtml] = useState("");

  const handleCreate = createForm.handleSubmit((d) => {
    createMutation.mutate({
      name: d.name,
      subject: d.subject,
      htmlBody: d.htmlBody,
      attackType: d.attackType,
      difficulty: d.difficulty,
      industry: d.industry,
      tags: d.tags ? d.tags.split(",").map(t => t.trim()).filter(Boolean) : [],
    });
  });

  const activeCustomerOrgs = customers.filter(c => c.customer.status === "active");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{tr("msp.tplLibTitle")}</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{tr("msp.tplLibDesc")}</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              {tr("msp.newMspTemplate")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{tr("msp.createMspTemplate")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{tr("msp.templateName")}</Label>
                  <Input placeholder={tr("msp.templateNamePh")} {...createForm.register("name")} />
                </div>
                <div className="space-y-1.5">
                  <Label>{tr("msp.emailSubjectLine")}</Label>
                  <Input placeholder={tr("msp.subjectPh")} {...createForm.register("subject")} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>{tr("tpl.attackType")}</Label>
                  <Select defaultValue="credential_harvest" onValueChange={v => createForm.setValue("attackType", v as "credential_harvest" | "link_click" | "attachment" | "vishing" | "smishing" | "pretexting")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="credential_harvest">{tr("tpl.attack.credential_harvest")}</SelectItem>
                      <SelectItem value="link_click">{tr("tpl.attack.link_click")}</SelectItem>
                      <SelectItem value="attachment">{tr("tpl.attack.attachment")}</SelectItem>
                      <SelectItem value="pretexting">{tr("msp.atkPretexting")}</SelectItem>
                      <SelectItem value="smishing">{tr("tpl.attack.smishing")}</SelectItem>
                      <SelectItem value="vishing">{tr("tpl.attack.vishing")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{tr("tpl.difficulty")}</Label>
                  <Select defaultValue="medium" onValueChange={v => createForm.setValue("difficulty", v as "easy" | "medium" | "hard")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">{tr("tpl.diff.easy")}</SelectItem>
                      <SelectItem value="medium">{tr("tpl.diff.medium")}</SelectItem>
                      <SelectItem value="hard">{tr("tpl.diff.hard")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{tr("msp.industryOpt")}</Label>
                  <Input placeholder={tr("msp.industryPh")} {...createForm.register("industry")} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{tr("msp.tagsLabel")}</Label>
                <Input placeholder={tr("msp.tagsPh")} {...createForm.register("tags")} />
              </div>
              {/* HTML Editor + Live Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Code className="w-4 h-4 text-muted-foreground" />
                  <Label>{tr("msp.htmlBody")}</Label>
                  <span className="text-xs text-muted-foreground ml-auto">{tr("tpl.livePreviewNote")}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 h-72">
                  <Textarea
                    placeholder={tr("tpl.bodyPh")}
                    className="h-full font-mono text-xs resize-none"
                    {...createForm.register("htmlBody", {
                      onChange: (e) => setLiveHtml(e.target.value),
                    })}
                  />
                  <div className="border border-border/60 rounded-lg overflow-hidden bg-foam">
                    <div className="bg-secondary/50 px-3 py-1.5 border-b border-border/60 flex items-center gap-1.5">
                      <Eye className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{tr("tpl.livePreview")}</span>
                    </div>
                    <iframe
                      srcDoc={liveHtml || tr("msp.previewPlaceholder")}
                      className="w-full h-full border-0"
                      sandbox="allow-same-origin"
                      title="Email Preview"
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={createMutation.isPending} className="flex-1">
                  {createMutation.isPending ? tr("tpl.saving") : tr("msp.saveMspTemplate")}
                </Button>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>{tr("common.cancel")}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Template List */}
      {mspTemplates.length === 0 ? (
        <Card className="border-border/60 border-dashed">
          <CardContent className="py-16 text-center">
            <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">{tr("msp.noTemplates")}</p>
            <p className="text-sm text-muted-foreground/70 mt-1 mb-4">{tr("msp.noTemplatesDesc")}</p>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              {tr("msp.createFirst")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {mspTemplates.map(t => (
            <Card key={t.id} className="border-border/60">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm truncate">{t.name}</span>
                      <Badge variant="outline" className="text-xs capitalize flex-shrink-0">{tr("tpl.diff." + t.difficulty)}</Badge>
                      <Badge variant="outline" className="text-xs flex-shrink-0">{tr("tpl.attack." + t.attackType)}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{tr("tpl.subjectPrefix", { subject: t.subject })}</p>
                    {t.industry && <p className="text-xs text-muted-foreground/70 mt-0.5">{tr("msp.industryPrefix", { industry: t.industry })}</p>}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewTemplate({ name: t.name, htmlBody: t.htmlBody })}
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      {tr("tpl.preview")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pushingId === t.id || pushMutation.isPending}
                      onClick={() => {
                        setPushingId(t.id);
                        pushMutation.mutate({ templateId: t.id });
                      }}
                    >
                      <Send className="w-3.5 h-3.5 mr-1" />
                      {pushingId === t.id ? tr("msp.pushing") : tr("msp.pushToAll", { n: activeCustomerOrgs.length })}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                      onClick={() => deleteMutation.mutate({ templateId: t.id })}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Preview Dialog */}
      <Dialog open={!!previewTemplate} onOpenChange={() => setPreviewTemplate(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>{previewTemplate?.name}</DialogTitle>
          </DialogHeader>
          <div className="border border-border/60 rounded-lg overflow-hidden bg-foam h-96">
            <iframe
              srcDoc={previewTemplate?.htmlBody ?? ""}
              className="w-full h-full border-0"
              sandbox="allow-same-origin"
              title="Template Preview"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
