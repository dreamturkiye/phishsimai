import { useAuth } from "@/_core/hooks/useAuth";
import TrialBanner from "./TrialBanner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useEffect, useRef, useState } from "react";
import {
  Shield, LayoutDashboard, Mail, BookTemplate, Users, BarChart3,
  Settings, LogOut, ChevronDown, ChevronRight, Trophy, BookOpen,
  Menu, Building2, ShieldCheck, Network, ArrowLeftRight, ExternalLink,
  Bot, Wand2, Gauge, Activity, GraduationCap, Inbox, PhoneCall,
  ClipboardList, FileCheck2
} from "lucide-react";
import { cn } from "@/lib/utils";
import MiaWidget from "@/components/MiaWidget";
import { useT, useLocale, type Locale } from "@/i18n";

interface NavLeaf {
  label: string;
  href: string;
  icon: React.ElementType;
}

interface NavItem extends NavLeaf {
  badge?: string;
  children?: NavLeaf[];
}

function NavIcon({ icon: Icon, className }: { icon?: React.ElementType; className?: string }) {
  // ARCH-FIX: fallback when lucide icon import is missing — prevents ? placeholders
  const Safe = Icon ?? Shield;
  return <Safe className={className} aria-hidden />;
}

const navItems: NavItem[] = [
  // PS-NAV-01: Campaigns is the core action (create & launch simulations), so it is the first,
  // always-visible top-level item instead of being nested (hidden) under the Phishing group.
  { label: "nav.campaigns", href: "/campaigns", icon: Mail },
  { label: "nav.dashboard", href: "/dashboard", icon: LayoutDashboard },
  // PS-AI-UI: the AI group sits right after Kampanyalar/Panel (PS-NAV-01 keeps Campaigns first).
  // Autopilot is the headline child; the six capabilities follow in workflow order.
  {
    label: "nav.ai", href: "/ai", icon: Bot,
    children: [
      { label: "nav.aiAutopilot", href: "/ai/autopilot", icon: Bot },
      { label: "nav.aiBuilder", href: "/ai/campaign-builder", icon: Wand2 },
      { label: "nav.aiRisk", href: "/ai/risk", icon: Gauge },
      { label: "nav.aiOrchestrator", href: "/ai/orchestrator", icon: Activity },
      { label: "nav.aiMicroTraining", href: "/ai/micro-training", icon: GraduationCap },
      { label: "nav.aiReportToSim", href: "/ai/report-to-sim", icon: Inbox },
      { label: "nav.aiVishing", href: "/ai/vishing", icon: PhoneCall },
    ],
  },
  {
    label: "nav.phishing", href: "/campaigns", icon: Mail,
    children: [
      { label: "nav.templates", href: "/templates", icon: BookTemplate },
      { label: "nav.targets", href: "/targets", icon: Users },
      { label: "nav.training", href: "/training", icon: BookOpen },
      { label: "nav.surveys", href: "/surveys", icon: ClipboardList },
      { label: "nav.policy", href: "/policy", icon: FileCheck2 },
      { label: "nav.leaderboard", href: "/gamification", icon: Trophy },
    ],
  },
  { label: "nav.analytics", href: "/analytics", icon: BarChart3 },
  { label: "nav.compliance", href: "/compliance", icon: ShieldCheck },
  { label: "nav.settings", href: "/settings", icon: Settings },
];

function NavLink({ item, depth = 0 }: { item: NavItem; depth?: number }) {
  const t = useT();
  const [location, navigate] = useLocation();
  const [open, setOpen] = useState(() =>
    item.children?.some(c => location.startsWith(c.href)) || location.startsWith(item.href)
  );

  const isActive = location === item.href || (item.href !== "/dashboard" && location.startsWith(item.href) && !item.children);
  const isParentActive = item.children?.some(c => location.startsWith(c.href));

  if (item.children) {
    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
            isParentActive
              ? "text-foreground bg-accent"
              : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
          )}
        >
          <NavIcon icon={item.icon} className="w-4 h-4 flex-shrink-0" />
          <span className="flex-1 text-left">{t(item.label)}</span>
          {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>
        {open && (
          <div className="ml-4 mt-1 space-y-0.5 border-l border-border/50 pl-3">
            {(item.children ?? []).map(child => (
              <NavLink key={child.href} item={child} depth={1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      onClick={() => navigate(item.href)}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
        isActive
          ? "text-foreground bg-primary/15 text-primary"
          : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
      )}
    >
      <NavIcon icon={item.icon} className="w-4 h-4 flex-shrink-0" />
      <span>{t(item.label)}</span>
      {item.badge && (
        <Badge variant="secondary" className="ml-auto text-xs py-0 px-1.5 h-4">
          {item.badge}
        </Badge>
      )}
    </button>
  );
}

interface AppLayoutProps {
  children: React.ReactNode;
  title?: string;
  actions?: React.ReactNode;
}

export default function AppLayout({ children, title, actions }: AppLayoutProps) {
  const t = useT();
  const { locale, setLocale, adoptAccountLocale } = useLocale();
  const { user, isAuthenticated, loading, logout } = useAuth();
  const utils = trpc.useUtils();
  // PS-I18N-APP (2026-12-01): account-level locale. (a) When `me` resolves for a signed-in user,
  // adopt the saved `users.locale` once per user — it wins over the browser default. (b) When the
  // user flips EN/TR, persist it to the account via users.setLocale; localStorage stays the
  // instant local cache (setLocale already writes it).
  const setLocaleMutation = trpc.users.setLocale.useMutation({
    onSuccess: ({ locale: saved }) => {
      utils.auth.me.setData(undefined, (prev) => (prev ? { ...prev, locale: saved } : prev));
    },
  });
  const adoptedForUserId = useRef<number | null>(null);
  useEffect(() => {
    if (!user) { adoptedForUserId.current = null; return; }
    if (adoptedForUserId.current === user.id) return;
    adoptedForUserId.current = user.id;
    adoptAccountLocale(user.locale);
  }, [user, adoptAccountLocale]);
  const persistLocale = (lc: Locale) => {
    setLocale(lc);
    if (isAuthenticated) setLocaleMutation.mutate({ locale: lc });
  };
  const [, navigate] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  // BUG-06 FIX: multi-org switcher. Persist the selected index so a refresh restores
  // the org instead of bouncing back to the first one.
  const [activeOrgIdx, setActiveOrgIdxState] = useState<number>(() => {
    const saved = Number(localStorage.getItem("active_org_idx"));
    return Number.isInteger(saved) && saved >= 0 ? saved : 0;
  });
  const setActiveOrgIdx = (idx: number) => {
    setActiveOrgIdxState(idx);
    try { localStorage.setItem("active_org_idx", String(idx)); } catch { /* ignore */ }
  };
  const [showOrgSwitcher, setShowOrgSwitcher] = useState(false);

  const orgsQuery = trpc.orgs.myOrgs.useQuery(undefined, { enabled: isAuthenticated });
  const orgsData = orgsQuery.data;
  const orgs = Array.isArray(orgsData) ? orgsData : [];
  // myOrgs has produced a definitive answer only once data is present. Until then we
  // must NOT treat "no org" as real (that was the /setup redirect race on refresh).
  const orgsResolved = orgsData !== undefined;
  const currentOrg = orgs[activeOrgIdx]?.org ?? orgs[0]?.org;

  // BUG-18 FIX: MSP impersonation mode via localStorage
  const mspManagedOrg = (() => { try { return JSON.parse(localStorage.getItem("msp_managed_org") ?? "null"); } catch { return null; } })();

  // Check if user has an MSP tenant (for role-gated MSP nav item)
  const { data: mspTenant } = trpc.msp.getMyTenant.useQuery(undefined, { enabled: isAuthenticated });
  const isMsp = !!mspTenant;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = getLoginUrl();
    return null;
  }

  // Wait for myOrgs to RESOLVE before deciding "no org". While it's still loading,
  // show a spinner — never redirect. This is the fix for the /setup bounce loop.
  if (!orgsResolved) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Only now — the query resolved and the user genuinely has no org — go to setup.
  // PS-ONBOARD-01: "resolved" is not the same as "current". A CACHED empty list is also
  // defined, so right after org creation this branch fired against pre-creation data and
  // bounced the user back to /setup holding a success toast. If a refetch is in flight the
  // answer is still moving — wait for it rather than acting on data we know is stale.
  if (orgs.length === 0 && orgsQuery.isFetching) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (orgs.length === 0) {
    navigate("/setup");
    return null;
  }

  const sidebar = (
    <div className="flex flex-col h-full">
      {/* Logo — PS-MSP-WL-01: when a partner is managing a white-labelled client, the shell wears
          the CLIENT's brand (its logo, or a coloured chip with its brand name), not PhishSim's. */}
      <div className="p-4 border-b border-sidebar-border">
        <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2 w-full">
          {mspManagedOrg?.brandLogoUrl ? (
            <img src={mspManagedOrg.brandLogoUrl} alt={mspManagedOrg.brandName ?? mspManagedOrg.orgName} className="h-7 w-auto max-w-[140px] object-contain flex-shrink-0" />
          ) : mspManagedOrg?.brandName ? (
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-lg flex items-center justify-center flex-shrink-0 text-white text-xs font-bold" style={{ background: mspManagedOrg.brandPrimaryColor ?? "#6366f1" }}>
                {mspManagedOrg.brandName.charAt(0).toUpperCase()}
              </div>
              <span className="font-semibold text-sm truncate">{mspManagedOrg.brandName}</span>
            </div>
          ) : (
            <img src="/brand/phishsim-nav.png" alt="PhishSim AI" className="h-7 w-auto flex-shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            {currentOrg && !mspManagedOrg?.brandName && (
              <div className="text-xs text-muted-foreground truncate max-w-[120px]">{currentOrg.name}</div>
            )}
          </div>
        </button>
        {/* BUG-06 FIX: Org switcher for multi-org users */}
        {orgs.length > 1 && (
          <div className="mt-2 relative">
            <button
              onClick={() => setShowOrgSwitcher(!showOrgSwitcher)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md bg-accent/50 hover:bg-accent text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeftRight className="w-3 h-3 flex-shrink-0" />
              <span className="flex-1 text-left truncate">Switch Organization</span>
              <ChevronDown className="w-3 h-3 flex-shrink-0" />
            </button>
            {showOrgSwitcher && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border/60 rounded-lg shadow-lg z-50 overflow-hidden">
                {orgs.map((o, idx) => (
                  <button
                    key={o.org.id}
                    onClick={() => { setActiveOrgIdx(idx); setShowOrgSwitcher(false); navigate("/dashboard"); }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-accent/50 transition-colors ${
                      idx === activeOrgIdx ? "bg-primary/10 text-primary" : "text-foreground"
                    }`}
                  >
                    <Building2 className="w-3 h-3 flex-shrink-0" />
                    <span className="flex-1 text-left truncate">{o.org.name}</span>
                    {idx === activeOrgIdx && <Badge variant="outline" className="text-xs h-4 px-1 border-primary/30 text-primary">Active</Badge>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map(item => (
          <NavLink key={item.href} item={item} />
        ))}
        {/* MSP Portal — only visible to registered MSP partners */}
        {isMsp && (
          <div className="mt-2 pt-2 border-t border-sidebar-border/50">
            <NavLink item={{ label: "nav.mspPortal", href: "/msp", icon: Network, badge: "MSP" }} />
          </div>
        )}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-sidebar-border">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
          <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-semibold text-primary">
              {user?.name?.charAt(0)?.toUpperCase() ?? "U"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium truncate">{user?.name ?? t("appLayout.user")}</div>
            <div className="text-xs text-muted-foreground truncate">{user?.email ?? ""}</div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="w-7 h-7 text-muted-foreground hover:text-foreground flex-shrink-0"
            onClick={() => logout()}
            title={t("appLayout.signOut")}
          >
            <LogOut className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* BUG-18 FIX: MSP impersonation banner */}
      {mspManagedOrg && (
        <div className="sticky top-0 z-50 bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-amber-400">
            <Building2 className="w-4 h-4 flex-shrink-0" />
            <span>{t("appLayout.managingCustomer")} <strong>{mspManagedOrg.orgName}</strong></span>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="border-amber-500/40 text-amber-400 hover:bg-amber-500/10 h-7 text-xs"
            onClick={() => { localStorage.removeItem("msp_managed_org"); navigate("/msp"); }}
          >
            <ExternalLink className="w-3 h-3 mr-1.5" />
            {t("appLayout.returnToMsp")}
          </Button>
        </div>
      )}
      <div className="flex flex-1">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-56 bg-sidebar border-r border-sidebar-border flex-shrink-0 fixed left-0 top-0 bottom-0 z-30">
        {sidebar}
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-abyss/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-56 bg-sidebar border-r border-sidebar-border z-50">
            {sidebar}
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 lg:ml-56 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-14 border-b border-border/50 bg-background/80 backdrop-blur-xl flex items-center px-4 lg:px-6 gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden w-8 h-8"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="w-4 h-4" />
          </Button>
          {title && <h1 className="font-semibold text-base flex-1">{title}</h1>}
          <div role="group" aria-label={t("appLayout.language")} className="ml-auto flex items-center rounded-md border border-border/60 text-xs font-semibold overflow-hidden">
            {(["en", "tr"] as Locale[]).map((lc) => (
              <button key={lc} type="button" aria-pressed={locale === lc}
                onClick={() => persistLocale(lc)}
                className={"px-2 py-1 transition-colors " + (locale === lc ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {lc.toUpperCase()}
              </button>
            ))}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>

        {/* PS-TRIAL-01: trial countdown / upgrade nudge */}
        <TrialBanner orgId={currentOrg?.id} />

        {/* Page content */}
        <div className="flex-1 p-4 lg:p-6">
          {children}
        </div>
        {currentOrg && (
          <MiaWidget orgId={currentOrg.id} orgName={currentOrg.name} />
        )}
      </main>
      </div>
    </div>
  );
}
