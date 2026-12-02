import { useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Chrome, RefreshCw, Plug, PlugZap, ShieldCheck, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/i18n";

/**
 * PS-GOOGLE-DIRSYNC-01 — Google Workspace directory integration card.
 *
 * Connect an org's Google Workspace and auto-populate / keep current the employee roster (targets)
 * from the Admin SDK Directory API, instead of manual CSV. Honest states: when the Google OAuth app
 * is not configured on the deployment, it shows a clean "not configured yet" card and does nothing.
 * Only employees on a verified/enrolled domain are ever imported — the same compliance floor as CSV.
 * Reading the full directory requires a Workspace admin; a non-admin connect is surfaced plainly.
 */
export default function GoogleDirectoryIntegration({ orgId, isAdmin }: { orgId: number; isAdmin: boolean }) {
  const t = useT();
  const { data, refetch, isLoading } = trpc.google.status.useQuery({ orgId }, { enabled: !!orgId });
  const handledQuery = useRef(false);

  // Surface the callback result (?google=connected|error) once, then clean the URL.
  useEffect(() => {
    if (handledQuery.current) return;
    const params = new URLSearchParams(window.location.search);
    const s = params.get("google");
    if (!s) return;
    handledQuery.current = true;
    if (s === "connected") { toast.success(t("gdir.toastConnected")); refetch(); }
    else if (s === "error") {
      const reason = params.get("reason") || "";
      if (reason === "not_workspace_admin") toast.error(t("gdir.toastNotAdmin"));
      else toast.error(t("gdir.toastError", { reason }));
    }
    params.delete("google"); params.delete("reason");
    const qs = params.toString();
    window.history.replaceState({}, "", window.location.pathname + (qs ? `?${qs}` : ""));
  }, [refetch, t]);

  const connectUrl = trpc.google.connectUrl.useMutation({
    onSuccess: (d) => { if (d.url) window.location.href = d.url; },
    onError: (e) => toast.error(e.message),
  });
  const syncNow = trpc.google.syncNow.useMutation({
    onSuccess: (d) => { toast.success(t("gdir.toastSynced", { imported: d.imported, removed: d.removed, skipped: d.skipped })); refetch(); },
    onError: (e) => toast.error(e.message),
  });
  const disconnect = trpc.google.disconnect.useMutation({
    onSuccess: () => { toast.success(t("gdir.toastDisconnected")); refetch(); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading || !data) return null;

  const Header = (
    <CardHeader className="pb-3">
      <CardTitle className="text-sm font-semibold flex items-center gap-2">
        <Chrome className="w-3.5 h-3.5 text-primary" />
        {t("gdir.title")}
      </CardTitle>
      <p className="text-xs text-muted-foreground pt-1">{t("gdir.desc")}</p>
    </CardHeader>
  );

  // Not configured on the deployment: honest, inert state.
  if (!data.configured) {
    return (
      <Card className="border-border/60">
        {Header}
        <CardContent>
          <div className="flex items-start gap-2 text-xs text-muted-foreground border border-dashed border-border/60 rounded-lg p-4">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-400" />
            <span>{t("gdir.notConfigured")}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Configured but not connected: offer connect (admins only).
  if (!data.connected) {
    return (
      <Card className="border-border/60">
        {Header}
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground flex items-start gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary" />
            {t("gdir.complianceNote")}
          </p>
          <p className="text-xs text-muted-foreground flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-400" />
            {t("gdir.adminNote")}
          </p>
          {isAdmin ? (
            <Button size="sm" disabled={connectUrl.isPending} onClick={() => connectUrl.mutate({ orgId })}>
              <Plug className="w-3.5 h-3.5 mr-1.5" />
              {connectUrl.isPending ? t("gdir.connecting") : t("gdir.connect")}
            </Button>
          ) : (
            <div className="text-xs text-muted-foreground">{t("gdir.adminOnly")}</div>
          )}
        </CardContent>
      </Card>
    );
  }

  // Connected: status + actions.
  const err = data.status === "error" && data.lastError;
  return (
    <Card className="border-border/60">
      {Header}
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <Badge variant="outline" className="text-xs border bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
            <PlugZap className="w-2.5 h-2.5 mr-1" />{t("gdir.connected")}
          </Badge>
          <span className="text-xs text-muted-foreground font-mono">
            {t("gdir.workspace")}: {data.hostedDomain || data.adminEmail || t("gdir.none")}
          </span>
        </div>

        {err && (
          <div className="flex items-start gap-2 text-xs text-destructive border border-destructive/30 bg-destructive/5 rounded-lg p-3">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>{t("gdir.statusError")}: {data.lastError}</span>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Stat label={t("gdir.lastSync")} value={data.lastSyncAt ? new Date(data.lastSyncAt).toLocaleString() : t("gdir.never")} />
          <Stat label={t("gdir.imported")} value={String(data.lastImported)} />
          <Stat label={t("gdir.skipped")} value={String(data.lastSkipped)} />
          <Stat label={t("gdir.removed")} value={String(data.lastRemoved)} />
        </div>

        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">{t("gdir.coveredDomains")}</div>
          <div className="flex flex-wrap gap-1.5">
            {data.coveredDomains.length > 0 ? (
              data.coveredDomains.map((d) => (
                <Badge key={d} variant="secondary" className="text-xs h-5 px-1.5 font-mono">{d}</Badge>
              ))
            ) : (
              <span className="text-xs text-amber-500">{t("gdir.noDomains")}</span>
            )}
          </div>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2 pt-1">
            <Button size="sm" variant="outline" disabled={syncNow.isPending} onClick={() => syncNow.mutate({ orgId })}>
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${syncNow.isPending ? "animate-spin" : ""}`} />
              {syncNow.isPending ? t("gdir.syncing") : t("gdir.syncNow")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive"
              disabled={disconnect.isPending}
              onClick={() => { if (confirm(t("gdir.disconnectConfirm"))) disconnect.mutate({ orgId }); }}
            >
              {disconnect.isPending ? t("gdir.disconnecting") : t("gdir.disconnect")}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/40 bg-background p-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-xs font-medium mt-0.5 truncate" title={value}>{value}</div>
    </div>
  );
}
