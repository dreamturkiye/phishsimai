import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/i18n";

export default function Login() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // PS-TIER3-2FA-01: when the account has 2FA, login returns a short-lived challenge and we collect
  // the second factor before the session is issued.
  const [challenge, setChallenge] = useState<string | null>(null);
  const [twoFaCode, setTwoFaCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);

  // PS-TRIAL-START-01: old warm emails land on /login?mode=register. Send them to the
  // one-form trial page, keeping UTM + email prefill.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "register") {
      params.delete("mode");
      const q = params.toString();
      window.location.replace("/trial" + (q ? `?${q}` : ""));
      return;
    }
    const prefill = (params.get("email") || "").trim();
    if (prefill) setEmail(prefill);
  }, []);

  const redirectAfterLogin = () => {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get("redirect");
    window.location.href = redirect && redirect.startsWith("/") ? redirect : "/dashboard";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? t("login.errGeneric"));
      } else if (data.twoFactorRequired && data.challenge) {
        setChallenge(data.challenge);
      } else {
        redirectAfterLogin();
      }
    } catch {
      setError(t("login.errNetwork"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(useRecovery ? { challenge, recoveryCode: twoFaCode } : { challenge, code: twoFaCode }),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? t("login.errGeneric"));
      else redirectAfterLogin();
    } catch {
      setError(t("login.errNetwork"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">
            {challenge ? t("login.2fa.title") : t("login.title")}
          </CardTitle>
          <CardDescription>
            {challenge ? t("login.2fa.desc") : t("login.desc")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {challenge ? (
            <form onSubmit={handleVerify2fa} className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="twofa">{useRecovery ? t("login.2fa.recovery") : t("login.2fa.code")}</Label>
                <Input
                  id="twofa"
                  type="text"
                  inputMode={useRecovery ? "text" : "numeric"}
                  autoFocus
                  value={twoFaCode}
                  onChange={e => setTwoFaCode(e.target.value)}
                  required
                />
              </div>
              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading || !twoFaCode}>
                {loading ? t("login.pleaseWait") : t("login.2fa.verify")}
              </Button>
              <div className="flex justify-between text-sm">
                <button type="button" className="text-glow hover:underline" onClick={() => { setUseRecovery(r => !r); setTwoFaCode(""); setError(null); }}>
                  {useRecovery ? t("login.2fa.useCode") : t("login.2fa.useRecovery")}
                </button>
                <button type="button" className="text-muted-foreground hover:underline" onClick={() => { setChallenge(null); setTwoFaCode(""); setError(null); }}>
                  {t("login.2fa.back")}
                </button>
              </div>
            </form>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="email">{t("login.email")}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t("login.emailPh")}
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password">{t("login.password")}</Label>
              <Input
                id="password"
                type="password"
                placeholder={t("login.passwordPh")}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            {error && (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t("login.pleaseWait") : t("login.signIn")}
            </Button>
          </form>
          )}
          {!challenge && (
          <p className="mt-4 text-center text-sm text-muted-foreground">
            {t("login.noAccount")}{" "}
            <button
              type="button"
              className="text-glow hover:underline font-medium"
              onClick={() => { window.location.href = "/trial"; }}
            >
              {t("login.startTrial")}
            </button>
          </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
