// PS-TIER3 PR-A — Settings → Security + API tabs. 2FA enroll/verify/recovery, per-org password
// policy + 2FA mode (admin), personal password change, and per-org read-only API tokens.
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
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { ShieldCheck, KeyRound, Copy, Trash2, RefreshCw } from "lucide-react";

export function SecurityTabContent({ orgId, isAdmin }: { orgId?: number; isAdmin: boolean }) {
  const t = useT();
  const utils = trpc.useUtils();
  const settings = trpc.security.getSettings.useQuery({ orgId: orgId! }, { enabled: !!orgId });
  const status = trpc.security.twofaStatus.useQuery();

  // ── password policy editor (admin) ──
  const [pol, setPol] = useState<null | {
    twoFactorMode: "disabled" | "optional" | "required";
    pwMinLength: number; pwRequireUppercase: boolean; pwRequireLowercase: boolean;
    pwRequireNumber: boolean; pwRequireSymbol: boolean; pwExpiryDays: number;
  }>(null);
  const s = settings.data;
  const cur = pol ?? (s ? {
    twoFactorMode: s.twoFactorMode,
    pwMinLength: s.passwordPolicy.minLength,
    pwRequireUppercase: s.passwordPolicy.requireUppercase,
    pwRequireLowercase: s.passwordPolicy.requireLowercase,
    pwRequireNumber: s.passwordPolicy.requireNumber,
    pwRequireSymbol: s.passwordPolicy.requireSymbol,
    pwExpiryDays: s.passwordPolicy.expiryDays,
  } : null);
  const updateSettings = trpc.security.updateSettings.useMutation({
    onSuccess: () => { toast.success(t("sec.saved")); setPol(null); settings.refetch(); },
    onError: (e) => toast.error(e.message || t("sec.err")),
  });

  // ── 2FA enrollment state ──
  const [enroll, setEnroll] = useState<null | { secret: string; otpauthUri: string; recoveryCodes: string[] }>(null);
  const [code, setCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const enrollStart = trpc.security.twofaEnrollStart.useMutation({
    onSuccess: (d) => setEnroll(d),
    onError: (e) => toast.error(e.message || t("sec.err")),
  });
  const enrollVerify = trpc.security.twofaEnrollVerify.useMutation({
    onSuccess: () => { toast.success(t("sec.2fa.enabled")); setEnroll(null); setCode(""); status.refetch(); },
    onError: (e) => toast.error(e.message || t("sec.err")),
  });
  const disable2fa = trpc.security.twofaDisable.useMutation({
    onSuccess: () => { toast.success(t("sec.2fa.disabledToast")); setDisableCode(""); status.refetch(); },
    onError: (e) => toast.error(e.message || t("sec.err")),
  });
  const regen = trpc.security.twofaRegenerateRecovery.useMutation({
    onSuccess: (d) => { setEnroll({ secret: "", otpauthUri: "", recoveryCodes: d.recoveryCodes }); status.refetch(); },
    onError: (e) => toast.error(e.message || t("sec.err")),
  });

  // ── change own password ──
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  async function changePassword() {
    if (!newPw) return;
    setPwBusy(true);
    try {
      const r = await fetch("/api/auth/password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: curPw, newPassword: newPw, orgId }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || t("sec.err"));
      toast.success(t("sec.pw.changed")); setCurPw(""); setNewPw("");
    } catch (e: any) { toast.error(e.message || t("sec.err")); }
    finally { setPwBusy(false); }
  }

  const keyConfigured = s?.keyConfigured ?? status.data?.keyConfigured ?? true;

  return (
    <div className="space-y-4">
      {/* Org 2FA mode (admin) */}
      <Card className="bg-card border-border/60">
        <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><ShieldCheck className="w-4 h-4" />{t("sec.mode.heading")}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">{t("sec.mode.desc")}</p>
          {!keyConfigured && <p className="text-xs text-amber-500">{t("sec.mode.noKey")}</p>}
          {cur && (
            <div className="flex items-center gap-3">
              <Label className="text-xs">{t("sec.mode.label")}</Label>
              <Select value={cur.twoFactorMode} disabled={!isAdmin} onValueChange={(v) => setPol({ ...cur, twoFactorMode: v as any })}>
                <SelectTrigger className="h-7 w-40 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="disabled">{t("sec.mode.disabled")}</SelectItem>
                  <SelectItem value="optional">{t("sec.mode.optional")}</SelectItem>
                  <SelectItem value="required">{t("sec.mode.required")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Personal 2FA */}
      <Card className="bg-card border-border/60">
        <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><KeyRound className="w-4 h-4" />{t("sec.2fa.heading")}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">{status.data?.enabled ? t("sec.2fa.statusOn") : t("sec.2fa.statusOff")}</p>

          {!status.data?.enabled && !enroll && (
            <Button size="sm" className="h-7 text-xs" disabled={!keyConfigured || enrollStart.isPending} onClick={() => enrollStart.mutate()}>{t("sec.2fa.enable")}</Button>
          )}

          {enroll && enroll.secret && (
            <div className="space-y-3 rounded-lg border border-border/60 p-3">
              <p className="text-xs">{t("sec.2fa.step1")}</p>
              <div className="flex items-center gap-2">
                <code className="text-xs bg-muted px-2 py-1 rounded font-mono select-all break-all">{enroll.secret}</code>
                <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => { navigator.clipboard?.writeText(enroll.secret); toast.success(t("sec.api.copied")); }}><Copy className="w-3 h-3" /></Button>
              </div>
              <p className="text-[11px] text-muted-foreground break-all">{t("sec.2fa.otpauth")} <a className="underline" href={enroll.otpauthUri}>{enroll.otpauthUri}</a></p>
              <p className="text-xs">{t("sec.2fa.step2")}</p>
              <InputOTP maxLength={6} value={code} onChange={setCode}>
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}
                </InputOTPGroup>
              </InputOTP>
              <Button size="sm" className="h-7 text-xs" disabled={code.length !== 6 || enrollVerify.isPending} onClick={() => enrollVerify.mutate({ code })}>{t("sec.2fa.verify")}</Button>
              <RecoveryList codes={enroll.recoveryCodes} t={t} />
            </div>
          )}

          {enroll && !enroll.secret && (
            <div className="space-y-2 rounded-lg border border-border/60 p-3">
              <RecoveryList codes={enroll.recoveryCodes} t={t} />
              <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => setEnroll(null)}>OK</Button>
            </div>
          )}

          {status.data?.enabled && !enroll && (
            <div className="space-y-2">
              <p className="text-[11px] text-muted-foreground">{t("sec.2fa.remaining").replace("{n}", String(status.data.recoveryRemaining))}</p>
              <div className="flex items-center gap-2">
                <Input className="h-7 text-xs w-32" placeholder={t("sec.2fa.codePh")} value={disableCode} onChange={(e) => setDisableCode(e.target.value)} />
                <Button size="sm" variant="outline" className="h-7 text-xs" disabled={!disableCode || regen.isPending} onClick={() => regen.mutate({ code: disableCode })}><RefreshCw className="w-3 h-3 mr-1" />{t("sec.2fa.regenerate")}</Button>
                <Button size="sm" variant="destructive" className="h-7 text-xs" disabled={!disableCode || disable2fa.isPending} onClick={() => disable2fa.mutate({ code: disableCode })}>{t("sec.2fa.disable")}</Button>
              </div>
              <p className="text-[11px] text-muted-foreground">{t("sec.2fa.enterToDisable")}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Password policy (admin) */}
      <Card className="bg-card border-border/60">
        <CardHeader className="pb-2"><CardTitle className="text-sm">{t("sec.pw.heading")}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">{t("sec.pw.desc")}</p>
          {cur && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-xs w-48">{t("sec.pw.minLen")}</Label>
                <Input type="number" min={6} max={128} className="h-7 w-20 text-xs" disabled={!isAdmin} value={cur.pwMinLength} onChange={(e) => setPol({ ...cur, pwMinLength: Math.max(6, Math.min(128, Number(e.target.value) || 8)) })} />
              </div>
              {([["pwRequireUppercase", "sec.pw.upper"], ["pwRequireLowercase", "sec.pw.lower"], ["pwRequireNumber", "sec.pw.number"], ["pwRequireSymbol", "sec.pw.symbol"]] as const).map(([k, label]) => (
                <div key={k} className="flex items-center gap-2">
                  <Switch checked={cur[k]} disabled={!isAdmin} onCheckedChange={(v) => setPol({ ...cur, [k]: v })} />
                  <Label className="text-xs">{t(label)}</Label>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <Label className="text-xs w-48">{t("sec.pw.expiry")}</Label>
                <Input type="number" min={0} max={3650} className="h-7 w-24 text-xs" disabled={!isAdmin} value={cur.pwExpiryDays} onChange={(e) => setPol({ ...cur, pwExpiryDays: Math.max(0, Math.min(3650, Number(e.target.value) || 0)) })} />
                <span className="text-[11px] text-muted-foreground">{t("sec.pw.expiryNote")}</span>
              </div>
              {isAdmin && <Button size="sm" className="h-7 text-xs" disabled={updateSettings.isPending || !orgId} onClick={() => orgId && updateSettings.mutate({ orgId, ...cur })}>{t("sec.pw.save")}</Button>}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Change own password */}
      <Card className="bg-card border-border/60">
        <CardHeader className="pb-2"><CardTitle className="text-sm">{t("sec.changePw.heading")}</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <div className="flex flex-col gap-2 max-w-xs">
            <Input type="password" className="h-7 text-xs" placeholder={t("sec.changePw.current")} value={curPw} onChange={(e) => setCurPw(e.target.value)} />
            <Input type="password" className="h-7 text-xs" placeholder={t("sec.changePw.new")} value={newPw} onChange={(e) => setNewPw(e.target.value)} />
            <Button size="sm" className="h-7 text-xs w-40" disabled={pwBusy || !newPw} onClick={changePassword}>{t("sec.changePw.submit")}</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function RecoveryList({ codes, t }: { codes: string[]; t: (k: string) => string }) {
  if (!codes?.length) return null;
  return (
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 space-y-1">
      <p className="text-xs font-semibold">{t("sec.2fa.recoveryTitle")}</p>
      <p className="text-[11px] text-muted-foreground">{t("sec.2fa.recoveryNote")}</p>
      <div className="grid grid-cols-2 gap-1 font-mono text-xs select-all">{codes.map((c) => <span key={c}>{c}</span>)}</div>
      <Button size="sm" variant="outline" className="h-6 text-xs mt-1" onClick={() => { navigator.clipboard?.writeText(codes.join("\n")); toast.success(t("sec.api.copied")); }}><Copy className="w-3 h-3 mr-1" />{t("sec.api.copy")}</Button>
    </div>
  );
}

export function ApiTokensTabContent({ orgId, isAdmin }: { orgId?: number; isAdmin: boolean }) {
  const t = useT();
  const list = trpc.apiTokens.list.useQuery({ orgId: orgId! }, { enabled: !!orgId && isAdmin });
  const [name, setName] = useState("");
  const [fresh, setFresh] = useState<string | null>(null);
  const create = trpc.apiTokens.create.useMutation({
    onSuccess: (d) => { setFresh(d.token); setName(""); list.refetch(); },
    onError: (e) => toast.error(e.message || t("sec.err")),
  });
  const revoke = trpc.apiTokens.revoke.useMutation({
    onSuccess: () => list.refetch(),
    onError: (e) => toast.error(e.message || t("sec.err")),
  });
  if (!isAdmin) return <div className="text-xs text-muted-foreground">{t("sec.api.desc")}</div>;

  return (
    <div className="space-y-4">
      <Card className="bg-card border-border/60">
        <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><KeyRound className="w-4 h-4" />{t("sec.api.heading")}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">{t("sec.api.desc")}</p>
          <div className="flex items-center gap-2">
            <Input className="h-7 text-xs max-w-xs" placeholder={t("sec.api.namePh")} value={name} onChange={(e) => setName(e.target.value)} />
            <Button size="sm" className="h-7 text-xs" disabled={!name.trim() || create.isPending || !orgId} onClick={() => orgId && create.mutate({ orgId, name: name.trim() })}>{t("sec.api.create")}</Button>
          </div>

          {fresh && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1">
              <p className="text-[11px] text-muted-foreground">{t("sec.api.shownOnce")}</p>
              <div className="flex items-center gap-2">
                <code className="text-xs bg-muted px-2 py-1 rounded font-mono select-all break-all">{fresh}</code>
                <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => { navigator.clipboard?.writeText(fresh); toast.success(t("sec.api.copied")); }}><Copy className="w-3 h-3" /></Button>
              </div>
            </div>
          )}

          <div className="space-y-1">
            {(list.data ?? []).length === 0 && <p className="text-xs text-muted-foreground">{t("sec.api.none")}</p>}
            {(list.data ?? []).map((tok) => (
              <div key={tok.id} className="flex items-center justify-between rounded border border-border/50 px-3 py-2 text-xs">
                <div>
                  <span className="font-medium">{tok.name}</span>
                  <span className="text-muted-foreground font-mono ml-2">{tok.prefix}…</span>
                  {tok.revokedAt && <span className="text-red-400 ml-2">{t("sec.api.revoked")}</span>}
                  <div className="text-[11px] text-muted-foreground">{t("sec.api.lastUsed")}: {tok.lastUsedAt ? new Date(tok.lastUsedAt as any).toLocaleDateString() : t("sec.api.never")}</div>
                </div>
                {!tok.revokedAt && <Button size="sm" variant="ghost" className="h-6 text-xs text-red-400" disabled={revoke.isPending} onClick={() => orgId && revoke.mutate({ orgId, id: tok.id })}><Trash2 className="w-3 h-3 mr-1" />{t("sec.api.revoke")}</Button>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border/60">
        <CardHeader className="pb-2"><CardTitle className="text-sm">{t("sec.api.docsTitle")}</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-xs">
          <p className="text-muted-foreground">{t("sec.api.docsIntro")}</p>
          <pre className="bg-muted rounded p-2 overflow-x-auto text-[11px] leading-relaxed">{`GET /api/v1/ping
GET /api/v1/campaigns
GET /api/v1/campaigns/:id/results
GET /api/v1/risk-scores

curl -H "Authorization: Bearer psk_..." \\
  https://phishsimai.com/api/v1/campaigns`}</pre>
        </CardContent>
      </Card>
    </div>
  );
}
