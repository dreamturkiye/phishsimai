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
import { GlobalErrorHandler } from "./components/GlobalErrorHandler";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/tr" component={Home} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/campaigns" component={Campaigns} />
      <Route path="/campaigns/:id" component={CampaignDetail} />
      <Route path="/templates" component={Templates} />
      <Route path="/targets" component={Targets} />
      <Route path="/training" component={Training} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/gamification" component={Gamification} />
      <Route path="/settings" component={OrgSettings} />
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
