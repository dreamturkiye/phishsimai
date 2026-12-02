import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Send, FileCheck2, ShieldCheck, RefreshCw } from "lucide-react";
import { useT } from "@/i18n";

export default function PolicyAck() {
  const t = useT();
  const { isAuthenticated } = useAuth();
  const { orgId } = useActiveOrg();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const [documentUrl, setDocumentUrl] = useState("");
  const [repeatInterval, setRepeatInterval] = useState<"once" | "3m" | "6m" | "12m">("once");
  const [language, setLanguage] = useState<"tr" | "en">("tr");
  const [trainingModuleId, setTrainingModuleId] = useState<string>("none");
  const [trainingWhen, setTrainingWhen] = useState<"before" | "after">("after");
  const [reportId, setReportId] = useState<number | null>(null);
  const [sendId, setSendId] = useState<number | null>(null);
  const [selTargets, setSelTargets] = useState<number[]>([]);

  const { data: policies, refetch } = trpc.policy.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const { data: modules = [] } = trpc.training.modules.useQuery({}, { enabled: showCreate });
  const { data: targets = [] } = trpc.targets.list.useQuery({ orgId: orgId! }, { enabled: !!orgId && sendId !== null });
  const { data: report } = trpc.policy.get.useQuery({ orgId: orgId!, policyId: reportId! }, { enabled: !!orgId && reportId !== null });

  const createMutation = trpc.policy.create.useMutation({ onSuccess: () => { toast.success(t("pa.created")); setShowCreate(false); reset(); refetch(); }, onError: (e) => toast.error(e.message) });
  const sendMutation = trpc.policy.send.useMutation({ onSuccess: (r) => { r.rejected > 0 ? toast.warning(r.message) : toast.success(r.message); setSendId(null); setSelTargets([]); refetch(); }, onError: (e) => toast.error(e.message) });
  const closeMutation = trpc.policy.close.useMutation({ onSuccess: () => { toast.success(t("pa.closed")); refetch(); }, onError: (e) => toast.error(e.message) });

  function reset() { setTitle(""); setBodyHtml(""); setDocumentUrl(""); setRepeatInterval("once"); setLanguage("tr"); setTrainingModuleId("none"); setTrainingWhen("after"); }
  function submit() {
    if (!title.trim() || !bodyHtml.trim()) { toast.error(t("pa.needTitleBody")); return; }
    createMutation.mutate({
      orgId: orgId!, title: title.trim(), bodyHtml: bodyHtml.trim(),
      documentUrl: documentUrl.trim() || undefined, repeatInterval, language,
      trainingModuleId: trainingModuleId !== "none" ? Number(trainingModuleId) : undefined,
      trainingWhen: trainingModuleId !== "none" ? trainingWhen : undefined,
    });
  }
  const intervalLabel = (i: string) => t("pa.interval." + i);

  return (
    <AppLayout title={t("pa.title")} actions={<Button size="sm" onClick={() => { reset(); setShowCreate(true); }}><Plus className="w-3.5 h-3.5 mr-1.5" />{t("pa.new")}</Button>}>
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{t("pa.intro")}</p>
        {(policies ?? []).length === 0 && <Card className="border-border/60"><CardContent className="py-12 text-center text-sm text-muted-foreground"><ShieldCheck className="w-8 h-8 mx-auto mb-3 opacity-40" />{t("pa.empty")}</CardContent></Card>}
        <div className="grid gap-3">
          {(policies ?? []).map(p => (
            <Card key={p.id} className="border-border/60">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2"><span className="font-medium text-sm truncate">{p.title}</span>
                    <Badge variant="outline" className="text-xs">{t("pa.status." + p.status)}</Badge>
                    {p.repeatInterval !== "once" && <Badge variant="outline" className="text-xs"><RefreshCw className="w-3 h-3 mr-1" />{intervalLabel(p.repeatInterval)}</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{p.currentCycle > 0 ? t("pa.cycleN", { n: p.currentCycle }) : t("pa.notSent")}</div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button size="sm" variant="outline" onClick={() => setReportId(p.id)}><FileCheck2 className="w-3.5 h-3.5 mr-1.5" />{t("pa.report")}</Button>
                  {p.status !== "closed" && <Button size="sm" onClick={() => { setSendId(p.id); setSelTargets([]); }}><Send className="w-3.5 h-3.5 mr-1.5" />{t("pa.send")}</Button>}
                  {p.status !== "closed" && <Button size="sm" variant="ghost" onClick={() => closeMutation.mutate({ orgId: orgId!, policyId: p.id })}>{t("pa.close")}</Button>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Create */}
      <Dialog open={showCreate} onOpenChange={(o) => { if (!o) setShowCreate(false); }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t("pa.new")}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label className="text-xs">{t("pa.titleLabel")}</Label><Input value={title} onChange={e => setTitle(e.target.value)} className="bg-background border-border/60" /></div>
            <div className="space-y-1.5"><Label className="text-xs">{t("pa.bodyLabel")}</Label>
              <textarea value={bodyHtml} onChange={e => setBodyHtml(e.target.value)} rows={6} placeholder={t("pa.bodyPh")} className="w-full bg-background border border-border/60 rounded-md p-2.5 text-sm" />
              <p className="text-xs text-muted-foreground">{t("pa.bodyHelp")}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label className="text-xs">{t("pa.repeat")}</Label>
                <Select value={repeatInterval} onValueChange={(v) => setRepeatInterval(v as any)}><SelectTrigger className="bg-background border-border/60"><SelectValue /></SelectTrigger>
                  <SelectContent>{["once", "3m", "6m", "12m"].map(i => <SelectItem key={i} value={i}>{intervalLabel(i)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label className="text-xs">{t("pa.language")}</Label>
                <Select value={language} onValueChange={(v) => setLanguage(v as "tr" | "en")}><SelectTrigger className="bg-background border-border/60"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="tr">{t("cp.langTr")}</SelectItem><SelectItem value="en">{t("cp.langEn")}</SelectItem></SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5"><Label className="text-xs">{t("pa.docUrl")}</Label><Input value={documentUrl} onChange={e => setDocumentUrl(e.target.value)} placeholder="https://…" className="bg-background border-border/60" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label className="text-xs">{t("pa.training")}</Label>
                <Select value={trainingModuleId} onValueChange={setTrainingModuleId}><SelectTrigger className="bg-background border-border/60"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="none">{t("pa.trainingNone")}</SelectItem>{modules.map(m => <SelectItem key={m.id} value={String(m.id)}>{m.title}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {trainingModuleId !== "none" && (
                <div className="space-y-1.5"><Label className="text-xs">{t("pa.trainingWhen")}</Label>
                  <Select value={trainingWhen} onValueChange={(v) => setTrainingWhen(v as any)}><SelectTrigger className="bg-background border-border/60"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="before">{t("pa.before")}</SelectItem><SelectItem value="after">{t("pa.after")}</SelectItem></SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>
          <DialogFooter><Button variant="ghost" onClick={() => setShowCreate(false)}>{t("common.cancel")}</Button><Button disabled={createMutation.isPending} onClick={submit}>{createMutation.isPending ? t("pa.creating") : t("pa.create")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send */}
      <Dialog open={sendId !== null} onOpenChange={(o) => { if (!o) setSendId(null); }}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t("pa.sendTitle")}</DialogTitle></DialogHeader>
          <p className="text-xs text-muted-foreground mb-2">{t("pa.sendHelp")}</p>
          <div className="space-y-1.5">
            {targets.map(tg => (
              <label key={tg.id} className="flex items-center gap-2.5 p-2 rounded-md hover:bg-accent/30 cursor-pointer">
                <Checkbox checked={selTargets.includes(tg.id)} onCheckedChange={() => setSelTargets(s => s.includes(tg.id) ? s.filter(x => x !== tg.id) : [...s, tg.id])} />
                <div className="min-w-0"><div className="text-sm">{tg.firstName} {tg.lastName}</div><div className="text-xs text-muted-foreground truncate">{tg.email}</div></div>
              </label>
            ))}
          </div>
          <DialogFooter><Button variant="ghost" onClick={() => setSendId(null)}>{t("common.cancel")}</Button><Button disabled={sendMutation.isPending || selTargets.length === 0} onClick={() => sendMutation.mutate({ orgId: orgId!, policyId: sendId!, targetIds: selTargets })}>{sendMutation.isPending ? t("pa.sending") : t("pa.sendN", { n: selTargets.length })}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report */}
      <Dialog open={reportId !== null} onOpenChange={(o) => { if (!o) setReportId(null); }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{report?.policy.title ?? t("pa.report")}</DialogTitle></DialogHeader>
          {report && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 text-sm">
                <span className="text-muted-foreground">{t("pa.cycle")}: <b className="text-foreground">{report.cycle}</b></span>
                <span className="text-muted-foreground">{t("pa.sentTo")}: <b className="text-foreground">{report.invited}</b></span>
                <span className="text-muted-foreground">{t("pa.acknowledged")}: <b className="text-emerald-400">{report.acknowledged}</b></span>
              </div>
              <div className="space-y-1.5">
                {report.records.map(r => (
                  <div key={r.targetId} className="flex items-center justify-between text-xs">
                    <span>{report.targetNames[r.targetId] ?? "#" + r.targetId}</span>
                    <span className={r.acknowledgedAt ? "text-emerald-400" : "text-amber-400"}>{r.acknowledgedAt ? t("pa.ackYes") : t("pa.ackNo")}</span>
                  </div>
                ))}
                {report.records.length === 0 && <div className="text-xs text-muted-foreground">{t("pa.notSentYet")}</div>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
