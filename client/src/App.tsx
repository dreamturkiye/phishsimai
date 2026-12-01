import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Campaigns from "./pages/Campaigns";
import CampaignDetail from "./pages/CampaignDetail";
import Templates from "./pages/Templates";
import Targets from "./pages/Targets";
import Training from "./pages/Training";
import Analytics from "./pages/Analytics";
import Gamification from "./pages/Gamification";
import OrgSettings from "./pages/OrgSettings";
import OrgSetup from "./pages/OrgSetup";
import AcceptInvite from "./pages/AcceptInvite";
import ComplianceCenter from "./pages/ComplianceCenter";
import MspPortal from "./pages/MspPortal";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import BlogPost from "./pages/BlogPost";
import BlogIndex from "./pages/BlogIndex";
import TermsOfService from "./pages/TermsOfService";
import Login from "./pages/Login";
import TrialStart from "./pages/TrialStart";
import KnowBe4Alternative from "./pages/KnowBe4Alternative";
import SeoLanding from "./pages/SeoLanding";
import HQ from "./pages/HQ";
import HealTest from "./pages/HealTest";
import AiAutopilot from "./pages/AiAutopilot";
import AiCampaignBuilder from "./pages/AiCampaignBuilder";
import AiRisk from "./pages/AiRisk";
import AiOrchestrator from "./pages/AiOrchestrator";
import AiMicroTraining from "./pages/AiMicroTraining";
import AiReportToSim from "./pages/AiReportToSim";
import AiVishing from "./pages/AiVishing";
import { GlobalErrorHandler } from "./components/GlobalErrorHandler";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/tr" component={Home} />
      {/* PS-SEO-TR-01: Turkish SEO landings + blog (prerendered; see seoLandingsTr.ts) */}
      <Route path="/tr/oltalama-simulasyonu" component={SeoLanding} />
      <Route path="/tr/phishing-testi" component={SeoLanding} />
      <Route path="/tr/siber-guvenlik-farkindalik-egitimi" component={SeoLanding} />
      <Route path="/tr/kvkk-farkindalik-egitimi" component={SeoLanding} />
      <Route path="/tr/sosyal-muhendislik-testi" component={SeoLanding} />
      <Route path="/tr/mssp-icin-oltalama-egitimi" component={SeoLanding} />
      <Route path="/tr/knowbe4-alternatifi" component={SeoLanding} />
      <Route path="/tr/blog" component={BlogIndex} />
      <Route path="/tr/blog/:slug" component={BlogPost} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/campaigns" component={Campaigns} />
      <Route path="/campaigns/:id" component={CampaignDetail} />
      <Route path="/templates" component={Templates} />
      <Route path="/targets" component={Targets} />
      <Route path="/training" component={Training} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/gamification" component={Gamification} />
      <Route path="/settings" component={OrgSettings} />
      {/* PS-AI-UI: the six AI capabilities + the Autopilot switch, inside the authed app */}
      <Route path="/ai" component={AiAutopilot} />
      <Route path="/ai/autopilot" component={AiAutopilot} />
      <Route path="/ai/campaign-builder" component={AiCampaignBuilder} />
      <Route path="/ai/risk" component={AiRisk} />
      <Route path="/ai/orchestrator" component={AiOrchestrator} />
      <Route path="/ai/micro-training" component={AiMicroTraining} />
      <Route path="/ai/report-to-sim" component={AiReportToSim} />
      <Route path="/ai/vishing" component={AiVishing} />
      <Route path="/setup" component={OrgSetup} />
      <Route path="/register" component={TrialStart} />
      <Route path="/signup" component={TrialStart} />
      <Route path="/trial" component={TrialStart} />
      <Route path="/knowbe4-alternative" component={KnowBe4Alternative} />
      <Route path="/knowbe4" component={KnowBe4Alternative} />
      <Route path="/knowbe4-vs" component={SeoLanding} />
      <Route path="/knowbe4-pricing" component={SeoLanding} />
      <Route path="/knowbe4-for-msps" component={SeoLanding} />
      <Route path="/phishing-simulation-software" component={SeoLanding} />
      <Route path="/security-awareness-training" component={SeoLanding} />
      <Route path="/phishing-training-for-msps" component={SeoLanding} />
      <Route path="/pricing" component={Home} />
      <Route path="/invite/:token" component={AcceptInvite} />
      <Route path="/compliance" component={ComplianceCenter} />
      <Route path="/msp" component={MspPortal} />
      <Route path="/privacy" component={PrivacyPolicy} />
      <Route path="/blog" component={BlogIndex} />
      <Route path="/blog/:slug" component={BlogPost} />
      <Route path="/terms" component={TermsOfService} />
      <Route path="/login" component={Login} />
      <Route path="/hq" component={HQ} />
      <Route path="/heal-test" component={HealTest} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <GlobalErrorHandler />
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
