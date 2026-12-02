// PS-TIER3-CERT-01 — issue + list training/exam certificates. The certificate opens as a
// printable (Save-as-PDF) Turkish-safe HTML document at /api/cert/:certId.
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useT, useLocale } from "@/i18n";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Award } from "lucide-react";

export function CertificatesCard({ orgId }: { orgId?: number }) {
  const t = useT();
  const { locale } = useLocale();
  const modules = trpc.training.modules.useQuery({ language: locale }, { enabled: !!orgId });
  const list = trpc.certificates.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const [moduleId, setModuleId] = useState<string>("");
  const [score, setScore] = useState<string>("90");
  const [name, setName] = useState<string>("");
  const issue = trpc.certificates.issue.useMutation({
    onSuccess: () => { toast.success(t("tcert.issued")); setName(""); list.refetch(); },
    onError: (e) => toast.error(e.message),
  });
  const openCert = (certId: string) => { if (orgId) window.open(`/api/cert/${certId}?orgId=${orgId}&lang=${locale}`, "_blank"); };
  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Award className="w-4 h-4" />{t("tcert.heading")}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">{t("tcert.desc")}</p>
        <div className="flex flex-wrap items-end gap-2">
          <div><Label className="text-xs">{t("tcert.module")}</Label>
            <Select value={moduleId} onValueChange={setModuleId}>
              <SelectTrigger className="h-7 w-56 text-xs"><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>{(modules.data ?? []).map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.title}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label className="text-xs">{t("tcert.recipient")}</Label><Input className="h-7 w-48 text-xs" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><Label className="text-xs">{t("tcert.score")}</Label><Input type="number" min={0} max={100} className="h-7 w-20 text-xs" value={score} onChange={(e) => setScore(e.target.value)} /></div>
          <Button size="sm" className="h-7 text-xs" disabled={!moduleId || !name.trim() || issue.isPending || !orgId}
            onClick={() => orgId && issue.mutate({ orgId, moduleId: Number(moduleId), score: Math.max(0, Math.min(100, Number(score) || 0)), recipientName: name.trim(), language: locale })}>
            {t("tcert.issue")}
          </Button>
        </div>
        <div className="space-y-1">
          {(list.data ?? []).length === 0 && <p className="text-xs text-muted-foreground">{t("tcert.none")}</p>}
          {(list.data ?? []).map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded border border-border/50 px-3 py-1.5 text-xs">
              <div>{c.recipientName} · {c.moduleTitle} · {c.score}/100 · {t("tcert.grade")} {c.grade} · {t("tcert.date")}: {new Date(c.issuedAt as any).toLocaleDateString()}</div>
              <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => openCert(c.certId)}>{t("tcert.download")}</Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
