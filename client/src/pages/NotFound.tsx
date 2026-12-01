import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home } from "lucide-react";
import { useLocation } from "wouter";
import { Helmet } from "react-helmet-async";
import { useT } from "@/i18n";

export default function NotFound() {
  const [, setLocation] = useLocation();
  const t = useT();

  const handleGoHome = () => {
    setLocation("/");
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-foam to-foam">
      {/* PS-SEO-TR-01: the SPA catch-all answers unknown URLs with HTTP 200 (soft 404); keep them out of the index. */}
      <Helmet>
        <title>{`404 — ${t("notFound.title")}`}</title>
        <meta name="robots" content="noindex,follow" />
      </Helmet>
      <Card className="w-full max-w-lg mx-4 shadow-lg border-0 bg-white/80 backdrop-blur-sm">
        <CardContent className="pt-8 pb-8 text-center">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-red-100 rounded-full animate-pulse" />
              <AlertCircle className="relative h-16 w-16 text-red-500" />
            </div>
          </div>

          <h1 className="text-4xl font-bold text-trench mb-2">404</h1>

          <h2 className="text-xl font-semibold text-reef mb-4">
            {t("notFound.title")}
          </h2>

          <p className="text-kelp mb-8 leading-relaxed">
            {t("notFound.body")}
            <br />
            {t("notFound.body2")}
          </p>

          <div
            id="not-found-button-group"
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Button
              onClick={handleGoHome}
              className="bg-sky-glow hover:bg-sky-glow text-white px-6 py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
            >
              <Home className="w-4 h-4 mr-2" />
              {t("notFound.goHome")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
