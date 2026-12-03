// PS-TIER3 PR-B — Settings tabs: Do-Not-Email (Gönderilmeyecekler), SIEM, Recycle Bin (Çöp Kutusu).
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useT, useLocale } from "@/i18n";
import { getSiemPreset, siemPresetsByGroup } from "@shared/siemPresets";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MailX, Radio, Trash2, RotateCcw } from "lucide-react";

export function DoNotEmailTabContent({ orgId, isAdmin }: { orgId?: number; isAdmin: boolean }) {
  const t = useT();
  const list = trpc.doNotEmail.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const [email, setEmail] = useState("");
  const [kind, setKind] = useState<"person" | "group">("person");
  const [reason, setReason] = useState("");
  const add = trpc.doNotEmail.add.useMutation({
    onSuccess: () => { toast.success(t("dne.added")); setEmail(""); setReason(""); list.refetch(); },
    onError: (e) => toast.error(e.message),
  });
  const remove = trpc.doNotEmail.remove.useMutation({ onSuccess: () => list.refetch(), onError: (e) => toast.error(e.message) });
  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><MailX className="w-4 h-4" />{t("dne.heading")}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">{t("dne.desc")}</p>
        {isAdmin && (
          <div className="flex flex-wrap items-end gap-2">
            <div><Label className="text-xs">{t("dne.email")}</Label><Input className="h-7 text-xs w-56" placeholder={t("dne.emailPh")} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div><Label className="text-xs">{t("dne.kind")}</Label>
              <Select value={kind} onValueChange={(v) => setKind(v as any)}>
                <SelectTrigger className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="person">{t("dne.kind.person")}</SelectItem><SelectItem value="group">{t("dne.kind.group")}</SelectItem></SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">{t("dne.reason")}</Label><Input className="h-7 text-xs w-48" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
            <Button size="sm" className="h-7 text-xs" disabled={!email.trim() || add.isPending || !orgId} onClick={() => orgId && add.mutate({ orgId, email: email.trim(), kind, reason: reason.trim() || undefined })}>{t("dne.add")}</Button>
          </div>
        )}
        <div className="space-y-1">
          {(list.data ?? []).length === 0 && <p className="text-xs text-muted-foreground">{t("dne.none")}</p>}
          {(list.data ?? []).map((row) => (
            <div key={row.id} className="flex items-center justify-between rounded border border-border/50 px-3 py-1.5 text-xs">
              <div><span className="font-mono">{row.email}</span><span className="text-muted-foreground ml-2">{row.kind === "group" ? t("dne.kind.group") : t("dne.kind.person")}</span>{row.reason && <span className="text-muted-foreground ml-2">· {row.reason}</span>}</div>
              {isAdmin && <Button size="sm" variant="ghost" className="h-6 text-xs text-red-400" disabled={remove.isPending} onClick={() => orgId && remove.mutate({ orgId, id: row.id })}>{t("dne.remove")}</Button>}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

const SIEM_EVENTS = ["sent", "click", "credential", "report", "training_complete"] as const;

export function SiemTabContent({ orgId, isAdmin }: { orgId?: number; isAdmin: boolean }) {
  const t = useT();
  const { locale } = useLocale();
  const cfg = trpc.siem.getConfig.useQuery({ orgId: orgId! }, { enabled: !!orgId && isAdmin });
  const c = cfg.data;
  const [form, setForm] = useState<null | { enabled: boolean; vendor: string; endpointUrl: string; format: "json" | "cef"; authHeaderName: string; authHeaderValue: string; events: string[] }>(null);
  const cur = form ?? (c ? { enabled: c.enabled, vendor: (c as any).vendor ?? "custom", endpointUrl: c.endpointUrl ?? "", format: (c.format as "json" | "cef") ?? "json", authHeaderName: c.authHeaderName ?? "", authHeaderValue: "", events: c.events ?? [...SIEM_EVENTS] } : { enabled: false, vendor: "custom", endpointUrl: "", format: "json" as const, authHeaderName: "", authHeaderValue: "", events: [...SIEM_EVENTS] });
  const save = trpc.siem.setConfig.useMutation({ onSuccess: () => { toast.success(t("sec.saved")); setForm(null); cfg.refetch(); }, onError: (e) => toast.error(e.message) });
  const test = trpc.siem.test.useMutation({ onSuccess: (d) => { d.ok ? toast.success(t("siem.testOk")) : toast.error(t("siem.testFail")); cfg.refetch(); }, onError: (e) => toast.error(e.message) });
  if (!isAdmin) return <div className="text-xs text-muted-foreground">{t("siem.desc")}</div>;
  const toggleEvent = (ev: string) => setForm({ ...cur, events: cur.events.includes(ev) ? cur.events.filter((x) => x !== ev) : [...cur.events, ev] });
  const groups = siemPresetsByGroup();
  const preset = getSiemPreset(cur.vendor);
  const presetHint = preset && cur.vendor !== "custom" ? preset.hint[locale === "tr" ? "tr" : "en"] : null;
  const endpointPh = preset?.endpointPattern ?? "https://siem.example.com/collect";
  // Selecting a vendor prefills format + auth-header name; it never overwrites the endpoint URL or
  // token the admin typed (those stay theirs — only the placeholder changes).
  const onVendor = (id: string) => {
    const p = getSiemPreset(id);
    setForm({ ...cur, vendor: id, format: (p?.format as "json" | "cef") ?? cur.format, authHeaderName: p?.authHeaderName ?? (id === "custom" ? cur.authHeaderName : "") });
  };
  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Radio className="w-4 h-4" />{t("siem.heading")}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">{t("siem.desc")}</p>
        <div className="flex items-center gap-2"><Switch checked={cur.enabled} onCheckedChange={(v) => setForm({ ...cur, enabled: v })} /><Label className="text-xs">{t("siem.enabled")}</Label></div>
        <div>
          <Label className="text-xs">{t("siem.vendor")}</Label>
          <Select value={cur.vendor} onValueChange={onVendor}>
            <SelectTrigger className="h-7 w-72 max-w-full text-xs"><SelectValue placeholder={t("siem.vendorPh")} /></SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel className="text-[11px]">{t("siem.vendorGroup.global")}</SelectLabel>
                {groups.global.map((p) => <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>)}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel className="text-[11px]">{t("siem.vendorGroup.turkey")}</SelectLabel>
                {groups.turkey.map((p) => <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>)}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel className="text-[11px]">{t("siem.vendorGroup.custom")}</SelectLabel>
                {groups.custom.map((p) => <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>)}
              </SelectGroup>
            </SelectContent>
          </Select>
          {presetHint && <p className="text-[11px] text-muted-foreground mt-1 max-w-md">{presetHint}</p>}
        </div>
        <p className="text-[11px] text-muted-foreground max-w-md">{t("siem.presetNote")}</p>
        <div><Label className="text-xs">{t("siem.endpoint")}</Label><Input className="h-7 text-xs max-w-md" value={cur.endpointUrl} onChange={(e) => setForm({ ...cur, endpointUrl: e.target.value })} placeholder={endpointPh} /></div>
        <div className="flex items-center gap-2"><Label className="text-xs w-24">{t("siem.format")}</Label>
          <Select value={cur.format} onValueChange={(v) => setForm({ ...cur, format: v as any })}><SelectTrigger className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="json">JSON</SelectItem><SelectItem value="cef">CEF</SelectItem></SelectContent></Select>
        </div>
        <div className="flex flex-wrap gap-2">
          <div><Label className="text-xs">{t("siem.authName")}</Label><Input className="h-7 text-xs w-48" value={cur.authHeaderName} onChange={(e) => setForm({ ...cur, authHeaderName: e.target.value })} placeholder={preset?.authHeaderName ?? t("siem.authNamePh")} /></div>
          <div><Label className="text-xs">{t("siem.authValue")}</Label><Input className="h-7 text-xs w-56" type="password" value={cur.authHeaderValue} onChange={(e) => setForm({ ...cur, authHeaderValue: e.target.value })} placeholder={preset?.authValuePattern ?? t("siem.authValuePh")} /></div>
        </div>
        {c?.hasAuthHeader && <p className="text-[11px] text-muted-foreground">{t("siem.authSet")}</p>}
        <div>
          <Label className="text-xs">{t("siem.events")}</Label>
          <div className="flex flex-wrap gap-3 mt-1">
            {SIEM_EVENTS.map((ev) => (
              <label key={ev} className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input type="checkbox" checked={cur.events.includes(ev)} onChange={() => toggleEvent(ev)} />{t(`siem.ev.${ev}`)}
              </label>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" className="h-7 text-xs" disabled={save.isPending || !orgId} onClick={() => orgId && save.mutate({ orgId, enabled: cur.enabled, vendor: cur.vendor === "custom" ? null : cur.vendor, endpointUrl: cur.endpointUrl || null, format: cur.format, authHeaderName: cur.authHeaderName || null, authHeaderValue: cur.authHeaderValue ? cur.authHeaderValue : undefined, events: cur.events as any })}>{t("siem.save")}</Button>
          <Button size="sm" variant="outline" className="h-7 text-xs" disabled={test.isPending || !orgId || !c?.endpointUrl} onClick={() => orgId && test.mutate({ orgId })}>{t("siem.test")}</Button>
        </div>
        {c?.lastDeliveryAt && <p className="text-[11px] text-muted-foreground">{t("siem.lastDelivery")}: {new Date(c.lastDeliveryAt as any).toLocaleString()} · {t("siem.lastStatus")}: {c.lastStatus ?? "—"}{c.lastError ? ` (${c.lastError})` : ""}</p>}
      </CardContent>
    </Card>
  );
}

export function RecycleBinTabContent({ orgId, isAdmin }: { orgId?: number; isAdmin: boolean }) {
  const t = useT();
  const list = trpc.recycleBin.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const restore = trpc.recycleBin.restore.useMutation({ onSuccess: () => { toast.success(t("trash.restored")); list.refetch(); }, onError: (e) => toast.error(e.message) });
  const purge = trpc.recycleBin.purge.useMutation({ onSuccess: () => { toast.success(t("trash.purged")); list.refetch(); }, onError: (e) => toast.error(e.message) });
  const d = list.data;
  const section = (title: string, kind: "campaign" | "target" | "template", items: { id: number; name: string; email?: string; deletedAt: unknown }[]) => (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold">{title}</h4>
      {items.length === 0 && <p className="text-xs text-muted-foreground">{t("trash.empty")}</p>}
      {items.map((it) => (
        <div key={`${kind}-${it.id}`} className="flex items-center justify-between rounded border border-border/50 px-3 py-1.5 text-xs">
          <div>{it.name}{it.email && <span className="text-muted-foreground ml-2">{it.email}</span>}<span className="text-muted-foreground ml-2">· {t("trash.deletedAt")}: {it.deletedAt ? new Date(it.deletedAt as any).toLocaleDateString() : ""}</span></div>
          <div className="flex items-center gap-1">
            {isAdmin && <Button size="sm" variant="ghost" className="h-6 text-xs" disabled={restore.isPending} onClick={() => orgId && restore.mutate({ orgId, kind, id: it.id })}><RotateCcw className="w-3 h-3 mr-1" />{t("trash.restore")}</Button>}
            {isAdmin && <Button size="sm" variant="ghost" className="h-6 text-xs text-red-400" disabled={purge.isPending} onClick={() => { if (orgId && confirm(t("trash.purgeConfirm"))) purge.mutate({ orgId, kind, id: it.id }); }}><Trash2 className="w-3 h-3 mr-1" />{t("trash.purge")}</Button>}
          </div>
        </div>
      ))}
    </div>
  );
  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Trash2 className="w-4 h-4" />{t("trash.heading")}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">{t("trash.desc")}</p>
        {section(t("trash.campaigns"), "campaign", d?.campaigns ?? [])}
        {section(t("trash.targets"), "target", d?.targets ?? [])}
        {section(t("trash.templates"), "template", d?.templates ?? [])}
      </CardContent>
    </Card>
  );
}
