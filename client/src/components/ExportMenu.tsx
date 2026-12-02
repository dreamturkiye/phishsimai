// PS-TIER3-EXPORT-01 — CSV / XLSX / PDF export buttons. Opens the session-authed GET export route;
// CSV/XLSX download via Content-Disposition, PDF opens print-ready HTML (browser Save-as-PDF).
import { Button } from "@/components/ui/button";
import { useT, useLocale } from "@/i18n";
import { Download } from "lucide-react";

export function ExportMenu({ kind, orgId, campaignId }: { kind: "analytics" | "campaign"; orgId?: number; campaignId?: number }) {
  const t = useT();
  const { locale } = useLocale();
  if (!orgId) return null;
  const base = kind === "campaign" && campaignId
    ? `/api/reports/campaign/${campaignId}?orgId=${orgId}`
    : `/api/reports/analytics?orgId=${orgId}`;
  const open = (format: "csv" | "xlsx" | "pdf") => {
    const url = `${base}&format=${format}&lang=${locale}`;
    window.open(url, format === "pdf" ? "_blank" : "_self");
  };
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-muted-foreground mr-1 inline-flex items-center gap-1"><Download className="w-3 h-3" />{t("exp.export")}:</span>
      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => open("csv")}>{t("exp.csv")}</Button>
      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => open("xlsx")}>{t("exp.xlsx")}</Button>
      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => open("pdf")}>{t("exp.pdf")}</Button>
    </div>
  );
}
