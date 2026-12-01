// PS-AI-UI — Human Risk: org overview, per-employee 0–100 scores with explainable factors,
// top-20% auto-enqueue, recalculation, and the insurance-ready EVIDENCE export (never "certified").
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Gauge, RefreshCw, FileDown, Search, Flame, ChevronDown, ChevronUp } from "lucide-react";
import { useT, useLocale, fmtDate, fmtNumber } from "@/i18n";
import { useAiOverview, useAiAudit, useRiskProfiles, useRecomputeRisk, useEnqueueTopRisk, useAdaptiveQueue, openEvidenceExport, type RiskProfile } from "@/lib/aiApi";
import { AiHeader, DidDoingNext, AuditFeed, StatTile, RiskMeter, SectionTitle, AiEmpty } from "@/components/ai/AiKit";

type SortKey = "risk" | "prob" | "name" | "dept";

export default function AiRisk() {
  const t = useT();
  const { locale } = useLocale();
  const { orgId } = useActiveOrg();
  const [, navigate] = useLocation();
  const { data: ov } = useAiOverview(orgId);
  const { data: profiles, isLoading } = useRiskProfiles(orgId);
  const { data: queue } = useAdaptiveQueue(orgId);
  const { data: audit, isLoading: auditLoading } = useAiAudit(orgId, "risk", 15);
  const { data: targets = [] } = trpc.targets.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const { data: departments = [] } = trpc.departments.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const recompute = useRecomputeRisk(orgId, locale);
  const enqueue = useEnqueueTopRisk(orgId);

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState<string>("all");
  const [band, setBand] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("risk");
  const [onlyTop, setOnlyTop] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  const targetMap = useMemo(() => new Map(targets.map((x) => [x.id, x])), [targets]);
  const deptMap = useMemo(() => new Map(departments.map((d: any) => [d.id, d.name as string])), [departments]);
  const nextPlanByTarget = useMemo(() => new Map((queue ?? []).map((p) => [p.targetId, p])), [queue]);

  const rows = useMemo(() => {
    const list = (profiles ?? []).map((p) => {
      const tg = targetMap.get(p.targetId);
      return { p, name: tg ? `${tg.firstName} ${tg.lastName}`.trim() : `#${p.targetId}`, email: tg?.email ?? "", deptName: tg?.departmentId ? deptMap.get(tg.departmentId) ?? "" : "" };
    });
    const q = search.trim().toLowerCase();
    return list
      .filter((r) => !q || r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q))
      .filter((r) => dept === "all" || (dept === "none" ? !r.deptName : r.deptName === dept))
      .filter((r) => band === "all" || (band === "high" ? r.p.riskScore >= 70 : band === "medium" ? r.p.riskScore >= 40 && r.p.riskScore < 70 : r.p.riskScore < 40))
      .filter((r) => !onlyTop || r.p.autoEnqueued)
      .sort((a, b) => sort === "risk" ? b.p.riskScore - a.p.riskScore : sort === "prob" ? b.p.predictedClickProbability - a.p.predictedClickProbability : sort === "name" ? a.name.localeCompare(b.name, locale) : a.deptName.localeCompare(b.deptName, locale));
  }, [profiles, targetMap, deptMap, search, dept, band, sort, onlyTop, locale]);

  const dist = useMemo(() => {
    const all = profiles ?? [];
    const high = all.filter((p) => p.riskScore >= 70).length;
    const med = all.filter((p) => p.riskScore >= 40 && p.riskScore < 70).length;
    const low = all.length - high - med;
    return { high, med, low, n: all.length };
  }, [profiles]);

  const avg = ov?.risk.avgScore;
  const deptNames = Array.from(new Set((profiles ?? []).map((p) => { const tg = targetMap.get(p.targetId); return tg?.departmentId ? deptMap.get(tg.departmentId) ?? "" : ""; }).filter(Boolean))).sort();

  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast.success(ok); } catch (e) { toast.error((e as Error).message); } };

  return (
    <AppLayout title={t("ai.risk.title")}>
      <div className="space-y-6">
        <AiHeader
          icon={Gauge}
          title={t("ai.risk.title")}
          lead={t("ai.risk.lead")}
          settings={ov?.settings}
          action={<>
            <Button variant="outline" onClick={() => act(() => recompute.mutateAsync(), t("ai.risk.recalculated"))} disabled={recompute.isPending}><RefreshCw className={"w-4 h-4 mr-2 " + (recompute.isPending ? "animate-spin" : "")} aria-hidden />{t("ai.risk.recalculate")}</Button>
            <Button onClick={() => orgId && openEvidenceExport(orgId, locale)} disabled={!orgId}><FileDown className="w-4 h-4 mr-2" aria-hidden />{t("ai.risk.export")}</Button>
          </>}
        />
        <DidDoingNext
          did={ov ? t("ai.risk.did", { n: fmtNumber(ov.risk.profiles, locale) }) : "…"}
          doing={ov?.settings.enabled ? t("ai.risk.doingOn") : t("ai.risk.doingOff")}
          next={ov ? t("ai.risk.next", { n: fmtNumber(ov.risk.topRisk, locale) }) : "…"}
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatTile label={t("ai.risk.avg")} value={avg == null ? "—" : <>{avg}<span className="text-base text-muted-foreground font-medium">/100</span></>} tone={avg == null ? "text-muted-foreground" : avg >= 70 ? "text-lure" : avg >= 40 ? "text-amber-glow" : "text-glow"} />
          <StatTile label={t("ai.risk.bandHigh")} value={fmtNumber(dist.high, locale)} tone="text-lure" hint={t("ai.risk.bandHighHint")} />
          <StatTile label={t("ai.risk.bandMedium")} value={fmtNumber(dist.med, locale)} tone="text-amber-glow" hint={t("ai.risk.bandMediumHint")} />
          <StatTile label={t("ai.risk.bandLow")} value={fmtNumber(dist.low, locale)} tone="text-glow" hint={t("ai.risk.bandLowHint")} />
        </div>

        {dist.n > 0 && (
          <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-muted/40" aria-label={t("ai.risk.distribution")}>
            <div className="bg-lure h-full" style={{ width: `${(dist.high / dist.n) * 100}%` }} />
            <div className="bg-amber-glow h-full" style={{ width: `${(dist.med / dist.n) * 100}%` }} />
            <div className="bg-glow h-full" style={{ width: `${(dist.low / dist.n) * 100}%` }} />
          </div>
        )}

        <Card className="border-border/60">
          <CardContent className="p-5">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("ai.risk.search")} className="pl-9" />
              </div>
              <Select value={dept} onValueChange={setDept}>
                <SelectTrigger className="w-full lg:w-44"><SelectValue placeholder={t("ai.risk.dept")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("ai.risk.allDepts")}</SelectItem>
                  {deptNames.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  <SelectItem value="none">{t("ai.risk.noDept")}</SelectItem>
                </SelectContent>
              </Select>
              <Select value={band} onValueChange={setBand}>
                <SelectTrigger className="w-full lg:w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("ai.risk.allBands")}</SelectItem>
                  <SelectItem value="high">{t("ai.risk.bandHigh")}</SelectItem>
                  <SelectItem value="medium">{t("ai.risk.bandMedium")}</SelectItem>
                  <SelectItem value="low">{t("ai.risk.bandLow")}</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                <SelectTrigger className="w-full lg:w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="risk">{t("ai.risk.sortRisk")}</SelectItem>
                  <SelectItem value="prob">{t("ai.risk.sortProb")}</SelectItem>
                  <SelectItem value="name">{t("ai.risk.sortName")}</SelectItem>
                  <SelectItem value="dept">{t("ai.risk.sortDept")}</SelectItem>
                </SelectContent>
              </Select>
              <Button variant={onlyTop ? "default" : "outline"} onClick={() => setOnlyTop((v) => !v)} className="lg:ml-auto">
                <Flame className="w-4 h-4 mr-2" aria-hidden />{t("ai.risk.topToggle", { n: fmtNumber(ov?.risk.autoEnqueued ?? 0, locale) })}
              </Button>
              <Button variant="ghost" onClick={() => act(() => enqueue.mutateAsync(), t("ai.risk.enqueued"))} disabled={enqueue.isPending || !profiles?.length}>{t("ai.risk.enqueue")}</Button>
            </div>

            {isLoading ? (
              <div className="text-sm text-muted-foreground py-8 text-center">{t("ai.common.loading")}</div>
            ) : !profiles?.length ? (
              <AiEmpty icon={Gauge} title={t("ai.risk.emptyTitle")} body={t("ai.risk.emptyBody")} actionLabel={ov?.settings.enabled ? t("ai.risk.emptyActionOn") : t("ai.risk.emptyActionOff")} onAction={() => navigate(ov?.settings.enabled ? "/ai/orchestrator" : "/ai/autopilot")} />
            ) : (
              <div className="overflow-x-auto -mx-2">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("ai.risk.colEmployee")}</TableHead>
                      <TableHead>{t("ai.risk.colDept")}</TableHead>
                      <TableHead>{t("ai.risk.colScore")}</TableHead>
                      <TableHead>{t("ai.risk.colProb")}</TableHead>
                      <TableHead className="hidden md:table-cell">{t("ai.risk.colLast")}</TableHead>
                      <TableHead className="hidden md:table-cell">{t("ai.risk.colNext")}</TableHead>
                      <TableHead className="w-8" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(({ p, name, email, deptName }) => {
                      const expanded = open === p.id;
                      const next = nextPlanByTarget.get(p.targetId);
                      return (
                        <>
                          <TableRow key={p.id} className="cursor-pointer" onClick={() => setOpen(expanded ? null : p.id)}>
                            <TableCell>
                              <div className="font-medium flex items-center gap-2">{name}{p.autoEnqueued && <Badge className="bg-lure/15 text-lure border-lure/30" variant="outline">{t("ai.risk.topBadge")}</Badge>}</div>
                              <div className="text-xs text-muted-foreground">{email}</div>
                            </TableCell>
                            <TableCell className="text-sm">{deptName || <span className="text-muted-foreground">—</span>}</TableCell>
                            <TableCell><RiskMeter score={p.riskScore} /></TableCell>
                            <TableCell className="tabular-nums text-sm">{Math.round(p.predictedClickProbability * 100)}%</TableCell>
                            <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{p.lastEventType ? t(`ai.event.${p.lastEventType}`) : "—"} · {fmtDate(p.lastRecalculatedAt, locale)}</TableCell>
                            <TableCell className="hidden md:table-cell text-xs">{next ? <span>{t(`ai.diff.${next.recommendedDifficulty}`)} {attackLabel(t, next.recommendedAttackType)} · {t(`ai.channel.${next.recommendedChannel}`)}</span> : <span className="text-muted-foreground">—</span>}</TableCell>
                            <TableCell>{expanded ? <ChevronUp className="w-4 h-4" aria-hidden /> : <ChevronDown className="w-4 h-4" aria-hidden />}</TableCell>
                          </TableRow>
                          {expanded && (
                            <TableRow key={`${p.id}-x`} className="bg-reef/20 hover:bg-reef/20">
                              <TableCell colSpan={7}>
                                <Factors p={p} />
                              </TableCell>
                            </TableRow>
                          )}
                        </>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-3">{t("ai.risk.evidenceNote")}</p>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="p-5">
            <SectionTitle>{t("ai.risk.recent")}</SectionTitle>
            <AuditFeed items={audit} loading={auditLoading} limit={10} />
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export function attackLabel(t: (k: string) => string, type: string): string {
  const k = `ai.attack.${type}`;
  const v = t(k);
  return v === k ? type.replace(/_/g, " ") : v;
}

function Factors({ p }: { p: RiskProfile }) {
  const t = useT();
  const factors = Object.entries(p.susceptibilityFactors ?? {}).sort((a, b) => b[1] - a[1]);
  const rationale = p.rationale ?? [];
  return (
    <div className="grid md:grid-cols-2 gap-4 py-2">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">{t("ai.risk.factors")}</div>
        {factors.length ? (
          <ul className="space-y-1.5">
            {factors.map(([k, v]) => (
              <li key={k} className="flex items-center gap-3 text-sm">
                <span className="w-36 truncate text-muted-foreground">{factorLabel(t, k)}</span>
                <div className="h-1.5 flex-1 rounded-full bg-muted/60 overflow-hidden"><div className="h-full bg-sky-glow rounded-full" style={{ width: `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%` }} /></div>
                <span className="tabular-nums text-xs w-10 text-right">{Math.round(v * 100)}%</span>
              </li>
            ))}
          </ul>
        ) : <div className="text-sm text-muted-foreground">—</div>}
      </div>
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">{t("ai.risk.why")}</div>
        {rationale.length ? <ul className="list-disc pl-5 space-y-1 text-sm">{rationale.map((r, i) => <li key={i}>{r}</li>)}</ul> : <div className="text-sm text-muted-foreground">—</div>}
      </div>
    </div>
  );
}

function factorLabel(t: (k: string) => string, k: string): string {
  const key = `ai.factor.${k}`;
  const v = t(key);
  return v === key ? k.replace(/([A-Z])/g, " $1").toLowerCase() : v;
}
