// PS-DARKWEB-01 — "Dark Web Exposure" / "Karanlık Ağ Maruziyeti" dashboard panel.
//
// Shows how many of the org's own enrolled credentials appear in known breaches, the breach
// list (name + date), a provenance line (source + checkedAt — always shown), a refresh action,
// and an honest NOT_CHECKED state when the source was unavailable (never a fabricated 0).
// FREE TO ALL TIERS: there is no paywall or upgrade prompt here. Bilingual via the catalog.
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ShieldAlert, ShieldCheck, RefreshCw, Globe, HelpCircle } from "lucide-react";
import { useT, useLocale, fmtDate, fmtNumber } from "@/i18n";
import { useDarkwebExposure, useRefreshDarkweb } from "@/lib/darkwebApi";

const SOURCE_LABEL: Record<string, string> = { xposedornot: "XposedOrNot", hibp: "Have I Been Pwned", none: "—" };

export default function DarkWebExposureCard({ orgId }: { orgId?: number }) {
  const t = useT();
  const { locale } = useLocale();
  const { data, isLoading } = useDarkwebExposure(orgId);
  const refresh = useRefreshDarkweb(orgId);

  // Flag OFF (or not loaded as enabled) → render nothing.
  if (!data?.enabled) return null;

  const ex = data.exposure;
  const notChecked = !ex || ex.status === "not_checked";
  const count = ex?.count ?? 0;
  const clean = !notChecked && count === 0;

  const onRefresh = async () => {
    try {
      const r = await refresh.mutateAsync();
      if (r.exposure.status === "not_checked") toast.message(t("darkweb.refreshNotChecked"));
      else toast.success(t("darkweb.refreshed", { n: fmtNumber(r.exposure.count, locale) }));
    } catch (e) { toast.error((e as Error).message); }
  };

  const Icon = notChecked ? HelpCircle : clean ? ShieldCheck : ShieldAlert;
  const tone = notChecked ? "text-muted-foreground" : clean ? "text-glow" : "text-lure";

  return (
    <Card className={"border-border/60 " + (!notChecked && !clean ? "border-lure/30 bg-lure/5" : "")}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className={"inline-flex w-8 h-8 rounded-lg items-center justify-center bg-muted/40 " + tone}><Icon className="w-4 h-4" aria-hidden /></span>
            <div className="min-w-0">
              <div className="font-semibold">{t("darkweb.title")}</div>
              <div className="text-xs text-muted-foreground truncate">{t("darkweb.subtitle")}</div>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onRefresh} disabled={refresh.isPending || !orgId}>
            <RefreshCw className={"w-4 h-4 mr-2 " + (refresh.isPending ? "animate-spin" : "")} aria-hidden />{t("darkweb.refresh")}
          </Button>
        </div>

        {isLoading ? (
          <div className="text-sm text-muted-foreground py-6 text-center">{t("darkweb.loading")}</div>
        ) : notChecked ? (
          <div className="rounded-lg border border-dashed border-border/60 p-4">
            <div className="text-sm font-medium mb-1">{t("darkweb.notCheckedTitle")}</div>
            <p className="text-xs text-muted-foreground">{t("darkweb.notCheckedBody")}</p>
          </div>
        ) : (
          <>
            <div className="flex items-end gap-3 mb-3">
              <div className={"text-5xl font-black leading-none " + tone}>{fmtNumber(count, locale)}</div>
              <div className="text-xs text-muted-foreground pb-1">{clean ? t("darkweb.cleanLabel") : t("darkweb.countLabel")}</div>
            </div>

            {clean ? (
              <p className="text-sm text-muted-foreground">{t("darkweb.cleanBody")}</p>
            ) : (
              <div className="space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("darkweb.breachesHeading")}</div>
                <ul className="divide-y divide-border/40">
                  {(ex?.breaches ?? []).slice(0, 6).map((b) => (
                    <li key={b.name} className="flex items-center justify-between py-1.5 text-sm">
                      <span className="font-medium truncate">{b.name}</span>
                      <span className="text-xs text-muted-foreground tabular-nums ml-3 shrink-0">{b.date || "—"}</span>
                    </li>
                  ))}
                </ul>
                {(ex?.breaches.length ?? 0) > 6 && (
                  <div className="text-xs text-muted-foreground">{t("darkweb.moreBreaches", { n: fmtNumber((ex!.breaches.length - 6), locale) })}</div>
                )}
              </div>
            )}
          </>
        )}

        {/* Provenance line — ALWAYS shown (source + when checked). */}
        <div className="mt-4 pt-3 border-t border-border/40 flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
          <Globe className="w-3.5 h-3.5" aria-hidden />
          {notChecked ? (
            <span>{t("darkweb.provNotChecked")}</span>
          ) : (
            <span>{t("darkweb.provenance", { source: SOURCE_LABEL[ex!.source] ?? ex!.source, when: fmtDate(ex!.checkedAt, locale) })}</span>
          )}
          <Badge variant="outline" className="border-glow/30 text-glow bg-glow/5">{t("darkweb.freeBadge")}</Badge>
        </div>
      </CardContent>
    </Card>
  );
}
