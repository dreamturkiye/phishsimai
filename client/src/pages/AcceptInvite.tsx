import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation, useParams } from "wouter";
import { useState } from "react";
import { toast } from "sonner";
import { Shield, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { getLoginUrl } from "@/const";
import { useT } from "@/i18n";

export default function AcceptInvite() {
  const t = useT();
  const { isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();
  // BUG-03 FIX: read token from route path param /invite/:token
  const { token = "" } = useParams<{ token: string }>();
  const [status, setStatus] = useState<"idle" | "accepting" | "success" | "error">("idle");

  const acceptMutation = trpc.orgs.acceptInvite.useMutation({
    onSuccess: () => {
      setStatus("success");
      setTimeout(() => navigate("/dashboard"), 2000);
    },
    onError: (e) => {
      setStatus("error");
      toast.error(e.message);
    },
  });

  const handleAccept = () => {
    if (!token) return;
    setStatus("accepting");
    acceptMutation.mutate({ token });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-sm border-border/60">
          <CardContent className="p-8 text-center">
            <Shield className="w-12 h-12 text-primary mx-auto mb-4" />
            <h2 className="font-bold text-lg mb-2">{t("invite.invitedTitle")}</h2>
            <p className="text-sm text-muted-foreground mb-6">{t("invite.invitedDesc")}</p>
            <Button className="w-full" onClick={() => window.location.href = getLoginUrl(`/invite/${token}`)}>
              {t("invite.signInToAccept")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-sm border-border/60">
        <CardContent className="p-8 text-center">
          {status === "success" ? (
            <>
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
              <h2 className="font-bold text-lg mb-2">{t("invite.acceptedTitle")}</h2>
              <p className="text-sm text-muted-foreground">{t("invite.acceptedDesc")}</p>
            </>
          ) : status === "error" ? (
            <>
              <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
              <h2 className="font-bold text-lg mb-2">{t("invite.invalidTitle")}</h2>
              <p className="text-sm text-muted-foreground mb-6">{t("invite.invalidDesc")}</p>
              <Button variant="outline" onClick={() => navigate("/")}>{t("invite.goHome")}</Button>
            </>
          ) : (
            <>
              <Shield className="w-12 h-12 text-primary mx-auto mb-4" />
              <h2 className="font-bold text-lg mb-2">{t("invite.acceptTitle")}</h2>
              <p className="text-sm text-muted-foreground mb-6">
                {token ? t("invite.clickToJoin") : t("invite.noToken")}
              </p>
              <Button
                className="w-full"
                disabled={!token || status === "accepting"}
                onClick={handleAccept}
              >
                {status === "accepting" ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{t("invite.accepting")}</>
                ) : t("invite.accept")}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
