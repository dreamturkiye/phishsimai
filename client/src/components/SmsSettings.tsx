// PS-SMS-01 — Settings tabs: SMS gateway (provider + own credentials + sender + test) and
// Do-Not-SMS (ret) suppression. Customer picks Netgsm or İleti Merkezi and enters THEIR OWN
// credentials; nothing is shared or hardcoded. Credentials are write-only (never read back).
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useT } from "@/i18n";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, PhoneOff } from "lucide-react";

type Provider = "netgsm" | "iletimerkezi";

export function SmsSettingsTabContent({ orgId, isAdmin }: { orgId?: number; isAdmin: boolean }) {
  const t = useT();
  const q = trpc.sms.getConfig.useQuery({ orgId: orgId! }, { enabled: !!orgId && isAdmin });
  const c = q.data?.config;
  const keyConfigured = q.data?.keyConfigured ?? true;

  const [provider, setProvider] = useState<Provider | null>(null);
  const [senderId, setSenderId] = useState<string | null>(null);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  // Credential inputs are write-only; blank = keep stored value.
  const [usercode, setUsercode] = useState("");
  const [password, setPassword] = useState("");
  const [imKey, setImKey] = useState("");
  const [imHash, setImHash] = useState("");
  // Test
  const [testEmail, setTestEmail] = useState("");
  const [testPhone, setTestPhone] = useState("");

  const curProvider: Provider = provider ?? (c?.provider as Provider) ?? "netgsm";
  const curSender = senderId ?? c?.senderId ?? "";
  const curEnabled = enabled ?? c?.enabled ?? false;

  const save = trpc.sms.setConfig.useMutation({
    onSuccess: () => { toast.success(t("sms.saved")); setUsercode(""); setPassword(""); setImKey(""); setImHash(""); q.refetch(); },
    onError: (e) => toast.error(e.message),
  });
  const test = trpc.sms.test.useMutation({
    onSuccess: (d) => { d.ok ? toast.success(t("sms.testOk")) : toast.error((t("sms.testFail")) + (d.error ? ` — ${d.error}` : "")); q.refetch(); },
    onError: (e) => toast.error(e.message),
  });

  if (!isAdmin) return <div className="text-xs text-muted-foreground">{t("sms.desc")}</div>;

  const onSave = () => {
    if (!orgId) return;
    save.mutate({
      orgId, enabled: curEnabled, provider: curProvider, senderId: curSender || null,
      netgsmUsercode: curProvider === "netgsm" && usercode ? usercode : undefined,
      netgsmPassword: curProvider === "netgsm" && password ? password : undefined,
      iletimerkeziKey: curProvider === "iletimerkezi" && imKey ? imKey : undefined,
      iletimerkeziHash: curProvider === "iletimerkezi" && imHash ? imHash : undefined,
    });
  };

  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><MessageSquare className="w-4 h-4" />{t("sms.heading")}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">{t("sms.desc")}</p>
        {!keyConfigured && <p className="text-[11px] text-amber-400">{t("sms.noKey")}</p>}

        <div className="flex items-center gap-2"><Switch checked={curEnabled} onCheckedChange={setEnabled} /><Label className="text-xs">{t("sms.enabled")}</Label></div>

        <div className="flex items-center gap-2">
          <Label className="text-xs w-24">{t("sms.provider")}</Label>
          <Select value={curProvider} onValueChange={(v) => setProvider(v as Provider)}>
            <SelectTrigger className="h-7 w-44 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="netgsm">Netgsm</SelectItem>
              <SelectItem value="iletimerkezi">İleti Merkezi</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div><Label className="text-xs">{t("sms.senderId")}</Label><Input className="h-7 text-xs w-48" value={curSender} onChange={(e) => setSenderId(e.target.value)} placeholder={t("sms.senderIdPh")} /></div>

        {curProvider === "netgsm" ? (
          <div className="flex flex-wrap gap-2">
            <div><Label className="text-xs">{t("sms.netgsm.usercode")}</Label><Input className="h-7 text-xs w-44" value={usercode} onChange={(e) => setUsercode(e.target.value)} placeholder={c?.hasCredentials ? t("sms.kept") : ""} /></div>
            <div><Label className="text-xs">{t("sms.netgsm.password")}</Label><Input type="password" className="h-7 text-xs w-44" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={c?.hasCredentials ? t("sms.kept") : ""} /></div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <div><Label className="text-xs">{t("sms.im.key")}</Label><Input className="h-7 text-xs w-56" value={imKey} onChange={(e) => setImKey(e.target.value)} placeholder={c?.hasCredentials ? t("sms.kept") : ""} /></div>
            <div><Label className="text-xs">{t("sms.im.hash")}</Label><Input type="password" className="h-7 text-xs w-56" value={imHash} onChange={(e) => setImHash(e.target.value)} placeholder={c?.hasCredentials ? t("sms.kept") : ""} /></div>
          </div>
        )}
        {c?.hasCredentials && <p className="text-[11px] text-muted-foreground">{t("sms.credsSet")}</p>}

        <div className="flex items-center gap-2">
          <Button size="sm" className="h-7 text-xs" disabled={save.isPending || !orgId} onClick={onSave}>{t("sms.save")}</Button>
        </div>

        <div className="pt-2 border-t border-border/50 space-y-2">
          <Label className="text-xs">{t("sms.test")}</Label>
          <p className="text-[11px] text-muted-foreground">{t("sms.testDesc")}</p>
          <div className="flex flex-wrap items-end gap-2">
            <div><Label className="text-[11px]">{t("sms.testEmail")}</Label><Input className="h-7 text-xs w-56" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="user@enrolled-domain.com" /></div>
            <div><Label className="text-[11px]">{t("sms.testPhone")}</Label><Input className="h-7 text-xs w-44" value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="+90 5xx xxx xx xx" /></div>
            <Button size="sm" variant="outline" className="h-7 text-xs" disabled={test.isPending || !orgId || !testEmail || !testPhone || !c?.hasCredentials} onClick={() => orgId && test.mutate({ orgId, recipientEmail: testEmail.trim(), phone: testPhone.trim() })}>{t("sms.sendTest")}</Button>
          </div>
        </div>

        {c?.lastSendAt && <p className="text-[11px] text-muted-foreground">{t("sms.lastSend")}: {new Date(c.lastSendAt as unknown as string).toLocaleString()} · {t("sms.lastStatus")}: {c.lastStatus ?? "—"}{c.lastError ? ` (${c.lastError})` : ""}</p>}
      </CardContent>
    </Card>
  );
}

export function DoNotSmsTabContent({ orgId, isAdmin }: { orgId?: number; isAdmin: boolean }) {
  const t = useT();
  const list = trpc.doNotSms.list.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const add = trpc.doNotSms.add.useMutation({
    onSuccess: () => { toast.success(t("dns2.added")); setPhone(""); setReason(""); list.refetch(); },
    onError: (e) => toast.error(e.message),
  });
  const remove = trpc.doNotSms.remove.useMutation({ onSuccess: () => list.refetch(), onError: (e) => toast.error(e.message) });
  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><PhoneOff className="w-4 h-4" />{t("dns2.heading")}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">{t("dns2.desc")}</p>
        {isAdmin && (
          <div className="flex flex-wrap items-end gap-2">
            <div><Label className="text-xs">{t("dns2.phone")}</Label><Input className="h-7 text-xs w-48" placeholder="+90 5xx xxx xx xx" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            <div><Label className="text-xs">{t("dns2.reason")}</Label><Input className="h-7 text-xs w-48" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
            <Button size="sm" className="h-7 text-xs" disabled={!phone.trim() || add.isPending || !orgId} onClick={() => orgId && add.mutate({ orgId, phone: phone.trim(), reason: reason.trim() || undefined })}>{t("dns2.add")}</Button>
          </div>
        )}
        <div className="space-y-1">
          {(list.data ?? []).length === 0 && <p className="text-xs text-muted-foreground">{t("dns2.none")}</p>}
          {(list.data ?? []).map((row) => (
            <div key={row.id} className="flex items-center justify-between rounded border border-border/50 px-3 py-1.5 text-xs">
              <div><span className="font-mono">{row.phone}</span>{row.source === "optout" && <span className="text-muted-foreground ml-2">{t("dns2.optout")}</span>}{row.reason && <span className="text-muted-foreground ml-2">· {row.reason}</span>}</div>
              {isAdmin && <Button size="sm" variant="ghost" className="h-6 text-xs text-red-400" disabled={remove.isPending} onClick={() => orgId && remove.mutate({ orgId, id: row.id })}>{t("dns2.remove")}</Button>}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
