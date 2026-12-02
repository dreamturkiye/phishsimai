import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useActiveOrg } from "@/contexts/OrgContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, BarChart3, Send, Trash2, ClipboardList } from "lucide-react";
import { useT } from "@/i18n";

type QType = "single" | "multi" | "scale" | "text";
type QForm = { id: string; text: string; type: QType; optionsText: string };

export default function Surveys() {
  const t = useT();
  const { isAuthenticated } = useAuth();
  const { orgId } = useActiveOrg();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [language, setLanguage] = useState<"tr" | "en">("tr");
  const [questions, setQuestions] = useState<QForm[]>([]);
  const [reportId, setReportId] = useState<number | null>(null);
  const [sendId, setSendId] = useState<number | null>(null);
  const [selTargets, setSelTargets] = useState<number[]>([]);

  const { data: surveys, refetch } = trpc.surveys.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const { data: templates } = trpc.surveys.templates.useQuery({ orgId: orgId! }, { enabled: !!orgId && showCreate });
  const { data: targets = [] } = trpc.targets.list.useQuery({ orgId: orgId! }, { enabled: !!orgId && sendId !== null });
  const { data: report } = trpc.surveys.get.useQuery({ orgId: orgId!, surveyId: reportId! }, { enabled: !!orgId && reportId !== null });

  const createMutation = trpc.surveys.create.useMutation({
    onSuccess: () => { toast.success(t("sv.created")); setShowCreate(false); resetForm(); refetch(); },
    onError: (e) => toast.error(e.message),
  });
  const sendMutation = trpc.surveys.send.useMutation({
    onSuccess: (r) => { r.rejected > 0 ? toast.warning(r.message) : toast.success(r.message); setSendId(null); setSelTargets([]); refetch(); },
    onError: (e) => toast.error(e.message),
  });
  const closeMutation = trpc.surveys.close.useMutation({ onSuccess: () => { toast.success(t("sv.closed")); refetch(); }, onError: (e) => toast.error(e.message) });

  function resetForm() { setTitle(""); setDescription(""); setAnonymous(false); setLanguage("tr"); setQuestions([]); }
  function addQuestion() { setQuestions(qs => [...qs, { id: "q" + (qs.length + 1), text: "", type: "single", optionsText: "" }]); }
  function applyTemplate(key: string) {
    const tpl = (templates ?? []).find(x => x.key === key);
    if (!tpl) return;
    setTitle(tpl.title); setDescription(tpl.description);
    setQuestions(tpl.questions.map((q, i) => ({ id: q.id || "q" + (i + 1), text: q.text, type: q.type as QType, optionsText: (q.options ?? []).join(", ") })));
  }
  function submit() {
    const qs = questions.filter(q => q.text.trim()).map(q => ({
      id: q.id, text: q.text.trim(), type: q.type,
      options: (q.type === "single" || q.type === "multi") ? q.optionsText.split(",").map(s => s.trim()).filter(Boolean) : undefined,
    }));
    if (!title.trim() || qs.length === 0) { toast.error(t("sv.needTitleQ")); return; }
    createMutation.mutate({ orgId: orgId!, title: title.trim(), description: description.trim() || undefined, anonymous, language, questions: qs });
  }

  return (
    <AppLayout title={t("sv.title")} actions={<Button size="sm" onClick={() => { resetForm(); setShowCreate(true); }}><Plus className="w-3.5 h-3.5 mr-1.5" />{t("sv.new")}</Button>}>
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{t("sv.intro")}</p>
        {(surveys ?? []).length === 0 && <Card className="border-border/60"><CardContent className="py-12 text-center text-sm text-muted-foreground"><ClipboardList className="w-8 h-8 mx-auto mb-3 opacity-40" />{t("sv.empty")}</CardContent></Card>}
        <div className="grid gap-3">
          {(surveys ?? []).map(s => (
            <Card key={s.id} className="border-border/60">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2"><span className="font-medium text-sm truncate">{s.title}</span>
                    <Badge variant="outline" className="text-xs">{t("sv.status." + s.status)}</Badge>
                    {s.anonymous && <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-400 border-emerald-500/30">{t("sv.anon")}</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{(s.questions ?? []).length} {t("sv.questions")}</div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button size="sm" variant="outline" onClick={() => setReportId(s.id)}><BarChart3 className="w-3.5 h-3.5 mr-1.5" />{t("sv.report")}</Button>
                  {s.status !== "closed" && <Button size="sm" onClick={() => { setSendId(s.id); setSelTargets([]); }}><Send className="w-3.5 h-3.5 mr-1.5" />{t("sv.send")}</Button>}
                  {s.status !== "closed" && <Button size="sm" variant="ghost" onClick={() => closeMutation.mutate({ orgId: orgId!, surveyId: s.id })}>{t("sv.close")}</Button>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Create */}
      <Dialog open={showCreate} onOpenChange={(o) => { if (!o) setShowCreate(false); }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t("sv.new")}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("sv.template")}</Label>
              <Select onValueChange={applyTemplate}><SelectTrigger className="bg-background border-border/60"><SelectValue placeholder={t("sv.templatePh")} /></SelectTrigger>
                <SelectContent>{(templates ?? []).map(tp => <SelectItem key={tp.key} value={tp.key}>{tp.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label className="text-xs">{t("sv.titleLabel")}</Label><Input value={title} onChange={e => setTitle(e.target.value)} className="bg-background border-border/60" /></div>
            <div className="space-y-1.5"><Label className="text-xs">{t("sv.descLabel")}</Label><Input value={description} onChange={e => setDescription(e.target.value)} className="bg-background border-border/60" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label className="text-xs">{t("sv.language")}</Label>
                <Select value={language} onValueChange={(v) => setLanguage(v as "tr" | "en")}><SelectTrigger className="bg-background border-border/60"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="tr">{t("cp.langTr")}</SelectItem><SelectItem value="en">{t("cp.langEn")}</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="flex items-end justify-between gap-2 rounded-md border border-border/60 p-3">
                <div><div className="text-sm font-medium">{t("sv.anon")}</div><div className="text-xs text-muted-foreground">{t("sv.anonDesc")}</div></div>
                <Switch checked={anonymous} onCheckedChange={setAnonymous} />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between"><Label className="text-xs">{t("sv.questions")}</Label><Button size="sm" variant="outline" onClick={addQuestion}><Plus className="w-3 h-3 mr-1" />{t("sv.addQuestion")}</Button></div>
              {questions.map((q, i) => (
                <div key={i} className="rounded-md border border-border/60 p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input placeholder={t("sv.questionPh")} value={q.text} onChange={e => setQuestions(qs => qs.map((x, j) => j === i ? { ...x, text: e.target.value } : x))} className="bg-background border-border/60" />
                    <Button size="icon" variant="ghost" onClick={() => setQuestions(qs => qs.filter((_, j) => j !== i))}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={q.type} onValueChange={(v) => setQuestions(qs => qs.map((x, j) => j === i ? { ...x, type: v as QType } : x))}><SelectTrigger className="bg-background border-border/60 w-40"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="single">{t("sv.qSingle")}</SelectItem><SelectItem value="multi">{t("sv.qMulti")}</SelectItem><SelectItem value="scale">{t("sv.qScale")}</SelectItem><SelectItem value="text">{t("sv.qText")}</SelectItem></SelectContent>
                    </Select>
                    {(q.type === "single" || q.type === "multi") && <Input placeholder={t("sv.optionsPh")} value={q.optionsText} onChange={e => setQuestions(qs => qs.map((x, j) => j === i ? { ...x, optionsText: e.target.value } : x))} className="bg-background border-border/60" />}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter><Button variant="ghost" onClick={() => setShowCreate(false)}>{t("common.cancel")}</Button><Button disabled={createMutation.isPending} onClick={submit}>{createMutation.isPending ? t("sv.creating") : t("sv.create")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send */}
      <Dialog open={sendId !== null} onOpenChange={(o) => { if (!o) setSendId(null); }}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t("sv.sendTitle")}</DialogTitle></DialogHeader>
          <p className="text-xs text-muted-foreground mb-2">{t("sv.sendHelp")}</p>
          <div className="space-y-1.5">
            {targets.map(tg => (
              <label key={tg.id} className="flex items-center gap-2.5 p-2 rounded-md hover:bg-accent/30 cursor-pointer">
                <Checkbox checked={selTargets.includes(tg.id)} onCheckedChange={() => setSelTargets(s => s.includes(tg.id) ? s.filter(x => x !== tg.id) : [...s, tg.id])} />
                <div className="min-w-0"><div className="text-sm">{tg.firstName} {tg.lastName}</div><div className="text-xs text-muted-foreground truncate">{tg.email}</div></div>
              </label>
            ))}
          </div>
          <DialogFooter><Button variant="ghost" onClick={() => setSendId(null)}>{t("common.cancel")}</Button><Button disabled={sendMutation.isPending || selTargets.length === 0} onClick={() => sendMutation.mutate({ orgId: orgId!, surveyId: sendId!, targetIds: selTargets })}>{sendMutation.isPending ? t("sv.sending") : t("sv.sendN", { n: selTargets.length })}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report */}
      <Dialog open={reportId !== null} onOpenChange={(o) => { if (!o) setReportId(null); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{report?.survey.title ?? t("sv.report")}</DialogTitle></DialogHeader>
          {report && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 text-sm">
                <span className="text-muted-foreground">{t("sv.invited")}: <b className="text-foreground">{report.invited}</b></span>
                <span className="text-muted-foreground">{t("sv.responded")}: <b className="text-foreground">{report.responded}</b></span>
                {report.anonymous && <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-400 border-emerald-500/30">{t("sv.anon")}</Badge>}
              </div>
              {report.distribution.map(d => (
                <div key={d.questionId} className="space-y-2">
                  <div className="text-sm font-medium">{d.text}</div>
                  {d.type === "text" ? (
                    <div className="space-y-1">{(d.textAnswers ?? []).slice(0, 20).map((a, i) => <div key={i} className="text-xs text-muted-foreground border-l-2 border-border pl-2">{a}</div>)}{(d.textAnswers ?? []).length === 0 && <div className="text-xs text-muted-foreground">{t("sv.noAnswers")}</div>}</div>
                  ) : (
                    <div className="space-y-1.5">{d.options.map(o => (
                      <div key={o.label} className="flex items-center gap-2 text-xs">
                        <span className="w-40 truncate text-muted-foreground">{o.label}</span>
                        <div className="flex-1 h-2 rounded-full bg-secondary/50 overflow-hidden"><div className="h-full bg-primary" style={{ width: o.pct + "%" }} /></div>
                        <span className="w-16 text-right font-medium">{o.pct}% ({o.count})</span>
                      </div>
                    ))}</div>
                  )}
                </div>
              ))}
              {!report.anonymous && report.recipients.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-border/50">
                  <div className="text-sm font-medium">{t("sv.whoResponded")}</div>
                  {report.recipients.map(r => (
                    <div key={r.targetId} className="flex items-center justify-between text-xs">
                      <span>{report.targetNames[r.targetId] ?? "#" + r.targetId}</span>
                      <span className={r.respondedAt ? "text-emerald-400" : "text-muted-foreground"}>{r.respondedAt ? t("sv.did") : t("sv.didnt")}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
